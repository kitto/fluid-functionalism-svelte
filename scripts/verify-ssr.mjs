// Svelte-only, no upstream file: the server-render check.
//
// Every page is prerendered, so its first paint is the server's HTML. Hydration must not move,
// resize, show or hide anything the server drew: a component whose first state is decided in an
// effect, by a browser-only read, or by an attachment that writes styles (motion) paints one
// way, then snaps to another when the scripts run. Upstream renders its first state on the
// server (motion/react writes `initial`, or `animate` under `initial={false}`, into the HTML),
// so a snap here is a port bug.
//
// For each page this holds the app's scripts back, records every element the server drew (its
// box, opacity, visibility), lets the scripts hydrate the same nodes, waits for the page to
// settle, and compares each node with its first paint. Hydration keeps the server's nodes, so
// the comparison is per node, not by selector.
//
// Verdicts per page:
//   resized   a server node's size changed by more than 2px
//   moved     a server node moved by more than 2px (reported only when nothing resized)
//   shown     a server node went from invisible (opacity < 0.05, hidden, no box) to visible
//   hidden    the reverse
//   replaced  a visible server node was dropped by hydration (a hydration mismatch, or a block
//             that renders again once the page is up)
//   added     a visible client-only node at least 8px each way
//   pageerror / console  a page error or console error
// Causes are reported, not consequences: the innermost node that changed size, not every box
// around it, and not the nodes it pushed along.
// A change passes when upstream's own site makes it on the same page (a measured overlay that
// can only be drawn once the page is up): the same
// kind of change on the same node, named by its data-slot, classes and text. A recording of
// upstream at the pinned sha says what upstream does. Changes listed in .upstream/ssr.json
// with their reason pass too. Anything else fails.
//
//   node scripts/verify-ssr.mjs --url <upstream origin> --record [--baseline <file>]
//       Records upstream's changes. Run it against `npm ci && next build && next start` in an
//       upstream checkout at the pinned sha. The page list comes from --pages (our site).
//
//   node scripts/verify-ssr.mjs --url <our origin> [--baseline <file>] [--only <path>]
//       [--viewport desktop|mobile] [--json out.json] [--jobs <pages at once>]
//       Checks our site against the recording. Exits 1 on any change upstream doesn't make.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values: opts } = parseArgs({
	options: {
		url: { type: 'string' },
		only: { type: 'string', multiple: true },
		json: { type: 'string' },
		viewport: { type: 'string', multiple: true },
		record: { type: 'boolean', default: false },
		baseline: { type: 'string', default: 'tests/ssr/upstream.json' },
		pages: { type: 'string' },
		jobs: { type: 'string', default: '1' },
	},
});
if (!opts.url) {
	console.error('usage: verify-ssr.mjs --url <site origin> [--only <path>] [--json out.json]');
	process.exit(2);
}
const origin = opts.url.replace(/\/+$/, '');

const VIEWPORTS = {
	desktop: { width: 1440, height: 900 },
	mobile: { width: 390, height: 844 },
};

/**
 * Our site's pages, from its sitemap (or --pages, our origin, when recording upstream). The
 * probe pages are our own test pages; upstream has none.
 * @returns {Promise<string[]>}
 */
async function pages() {
	if (opts.only?.length) return opts.only;
	const from = (opts.pages ?? origin).replace(/\/+$/, '');
	const xml = await (await fetch(`${from}/sitemap.xml`)).text();
	return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
		.map((m) => new URL(m[1]).pathname)
		.filter((path) => !path.startsWith('/probe'));
}

/**
 * A change without its coordinates, so ours and upstream's compare.
 * @param {string} line
 */
const normalize = (line) => line.replace(/ \([^()]*\)$/, '');

/** Runs in the page before hydration: records every element's first paint. */
function record() {
	/** @type {any} */ const w = window;
	const map = new Map();
	for (const el of document.body.querySelectorAll('*'))
		map.set(el, { ...w.__ssrBox(el), parent: el.parentElement });
	w.__ssr = map;
}

/** Installed before any page script: the per-element reading both passes share. */
function install() {
	/** @param {Element} el */
	const box = (el) => {
		const style = getComputedStyle(el);
		const r = el.getBoundingClientRect();
		let opacity = 1;
		for (
			let e = /** @type {Element | null} */ (el);
			e && e !== document.documentElement;
			e = e.parentElement
		)
			opacity *= Number(getComputedStyle(e).opacity);
		const visible =
			el.getClientRects().length > 0 && style.visibility !== 'hidden' && opacity >= 0.05;
		return {
			x: r.x + scrollX,
			y: r.y + scrollY,
			w: r.width,
			h: r.height,
			visible,
		};
	};
	/** @type {any} */ (window).__ssrBox = box;
}

/** Runs in the page after it settles: compares each recorded node with its first paint. */
function compare() {
	/** @type {any} */ const w = window;
	/** @type {Map<Element, any>} */ const before = w.__ssr;
	const describe = (/** @type {Element} */ el) => {
		const parts = [];
		for (
			let e = /** @type {Element | null} */ (el);
			e && e !== document.body && parts.length < 4;
			e = e.parentElement
		) {
			let part = e.tagName.toLowerCase();
			const slot = e.getAttribute('data-slot');
			if (slot) part += `[data-slot=${slot}]`;
			// Two classes, sorted: the docs pages' own class strings can list them in another order.
			// Plain utilities first: a port may add variant classes (`has-[…]:flex`) of its own.
			else if (typeof e.className === 'string' && e.className.trim()) {
				const all = e.className.trim().split(/\s+/).sort();
				const plain = all.filter((c) => !c.includes(':'));
				part += '.' + (plain.length ? plain : all).slice(0, 2).join('.');
			}
			parts.unshift(part);
			if (slot) break;
		}
		// Without whitespace: JSX drops the whitespace between elements that Svelte keeps.
		const text = (el.textContent ?? '').replace(/\s+/g, '').slice(0, 40);
		return parts.join(' > ') + (text ? ` "${text}"` : '');
	};
	const r = Math.round;
	/** @type {Map<Element, { kind: string, detail: string }>} */
	const events = new Map();
	for (const [el, a] of before) {
		if (!el.isConnected) {
			if (a.visible && a.w * a.h > 0)
				events.set(el, { kind: 'replaced', detail: `${r(a.w)}x${r(a.h)}` });
			continue;
		}
		const b = w.__ssrBox(el);
		if (a.visible !== b.visible) {
			if (a.w * a.h > 0 || b.w * b.h > 0)
				events.set(el, { kind: b.visible ? 'shown' : 'hidden', detail: `${r(b.w)}x${r(b.h)}` });
			continue;
		}
		if (!a.visible) continue;
		const detail = `${r(a.x)},${r(a.y)} ${r(a.w)}x${r(a.h)} → ${r(b.x)},${r(b.y)} ${r(b.w)}x${r(b.h)}`;
		if (Math.abs(a.w - b.w) > 2 || Math.abs(a.h - b.h) > 2)
			events.set(el, { kind: 'resized', detail });
		else if (Math.abs(a.x - b.x) > 2 || Math.abs(a.y - b.y) > 2)
			events.set(el, { kind: 'moved', detail });
	}
	// Client-only nodes big enough to push or cover server content. Portals at the end of
	// <body> (toasts, popups) are client-only by design.
	for (const el of document.body.querySelectorAll('*')) {
		if (before.has(el) || el.parentElement === document.body) continue;
		if (el.parentElement && !before.has(el.parentElement)) continue;
		const b = w.__ssrBox(el);
		if (b.visible && b.h >= 8 && b.w >= 8)
			events.set(el, { kind: 'added', detail: `${r(b.w)}x${r(b.h)}` });
	}
	// A node that hydration drew again in the same place, under the same parent, is no change
	// on screen (a block that picks its markup once the page is up, and picked the server's look).
	const same = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= 2;
	for (const [added, event] of events) {
		if (event.kind !== 'added') continue;
		const b = w.__ssrBox(added);
		for (const [el, other] of events) {
			if (other.kind !== 'replaced' || el.tagName !== added.tagName) continue;
			const a = before.get(el);
			if (a.parent !== added.parentElement) continue;
			if (!same(a.x, b.x) || !same(a.y, b.y) || !same(a.w, b.w) || !same(a.h, b.h)) continue;
			events.set(el, { kind: 'redrawn', detail: '' });
			events.delete(added);
			break;
		}
	}
	// Report causes, not consequences: a box that grew because something inside it grew is left
	// out (its innermost changed descendant is reported), and a node that only moved is reported
	// only when nothing on the page changed size or appeared (it is then the cause, a transform
	// say), and not when its parent moved the same way.
	const sized = [...events.values()].some((e) => e.kind !== 'moved' && e.kind !== 'redrawn');
	const out = [];
	for (const [el, event] of events) {
		if (event.kind === 'redrawn') continue;
		if (event.kind === 'moved') {
			if (sized) continue;
			const parent = el.parentElement;
			if (parent && events.get(parent)?.kind === 'moved') continue;
		} else if (event.kind === 'resized') {
			let inner = false;
			for (const other of events.keys()) {
				if (other !== el && el.contains(other) && events.get(other)?.kind !== 'moved') {
					inner = true;
					break;
				}
			}
			if (inner) continue;
		}
		// Inside a node that was replaced, added, shown or hidden, the outer node says it all.
		let inReplaced = false;
		for (let e = el.parentElement; e; e = e.parentElement) {
			const kind = events.get(e)?.kind;
			if (kind && kind !== 'moved' && kind !== 'resized') {
				inReplaced = true;
				break;
			}
		}
		if (inReplaced) continue;
		out.push(`${event.kind}: ${describe(el)} (${event.detail})`);
	}
	return out;
}

/**
 * Waits until no recorded node moves for three samples 150ms apart, or 6s.
 * @param {import('playwright').Page} page
 */
async function settle(page) {
	let last = '';
	let same = 0;
	const start = Date.now();
	while (Date.now() - start < 6000 && same < 3) {
		await page.waitForTimeout(150);
		const sig = await page.evaluate(() => {
			/** @type {any} */ const w = window;
			let s = 0;
			for (const el of document.body.querySelectorAll('*')) {
				const r = el.getBoundingClientRect();
				s =
					(s * 31 +
						Math.round(r.x) * 7 +
						Math.round(r.y) * 3 +
						Math.round(r.width) +
						Math.round(r.height)) %
					1e9;
			}
			return `${s}:${document.getAnimations().filter((a) => a.playState === 'running').length}:${w.__dummy ?? ''}`;
		});
		same = sig === last ? same + 1 : 0;
		last = sig;
	}
}

const upstream = (() => {
	if (opts.record) return {};
	try {
		return JSON.parse(readFileSync(opts.baseline, 'utf8')).pages;
	} catch {
		console.error(`No upstream recording at ${opts.baseline}: record one with --record.`);
		process.exit(2);
	}
})();

const allowed = (() => {
	try {
		return JSON.parse(readFileSync(new URL('../.upstream/ssr.json', import.meta.url), 'utf8'));
	} catch {
		return { expected: [] };
	}
})();

/** How much of an element's text a reading keeps (the in-page `.slice(0, 40)` above). */
const TEXT_CAP = 40;

/**
 * A change named by its kind, its own node and its text (numbers aside), without the nodes
 * around it: the docs pages around a component are ours, so their classes can differ from
 * upstream's. `cut` when the reading's text hit TEXT_CAP: a date with a two-digit day pushes
 * the cap one character earlier than a one-digit day, so the cut ends on another letter and
 * only the part before it can be compared.
 * @param {string} line
 */
const looseKey = (line) => {
	const m = /^(\w+): (.*?)(?: "([^"]*)")?$/.exec(normalize(line));
	if (!m) return { head: line, text: '', cut: false };
	const raw = m[3] ?? '';
	const cut = raw.length >= TEXT_CAP;
	// Text after a colon is often a measured readout ("Weight only: 2.4px wider", "same width"),
	// which varies with the machine's font rendering, and so are numbers elsewhere in text. Day
	// and month names come from today's date (a date picker's trigger), so they go too, and so
	// does a name the cap cut short ("Ap" of "Apr").
	const text = (cut ? raw.replace(/[A-Z][a-z]?$/, '') : raw)
		.replace(/:.*/, ':')
		.replace(/\d+(?:\.\d+)?/g, '#')
		.replace(/Mon|Tue|Wed|Thu|Fri|Sat|Sun/g, 'D')
		.replace(/Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/g, 'M');
	return { head: `${m[1]}: ${m[2].split(' > ').at(-1)}`, text, cut };
};

/**
 * Whether two loose keys name the same change: the same text, or, where either text was cut,
 * one text the start of the other.
 * @param {ReturnType<typeof looseKey>} a
 * @param {ReturnType<typeof looseKey>} b
 */
const sameLoose = (a, b) =>
	a.head === b.head &&
	(a.text === b.text ||
		((a.cut || b.cut) && (a.text.startsWith(b.text) || b.text.startsWith(a.text))));

/**
 * Each change upstream makes on a page can excuse one of ours: the same change, or failing
 * that the same change on the same kind of node (looseKey).
 * @param {string} key
 */
function upstreamPool(key) {
	const lines = (upstream[key] ?? []).map((line) => ({
		exact: normalize(line),
		loose: looseKey(line),
		used: false,
	}));
	/** @param {string} line */
	return (line) => {
		const hit =
			lines.find((l) => !l.used && l.exact === normalize(line)) ??
			lines.find((l) => !l.used && sameLoose(l.loose, looseKey(line)));
		if (hit) hit.used = true;
		return !!hit;
	};
}

/** @param {string} viewport @param {string} path @param {string} line */
function isExpected(viewport, path, line) {
	return allowed.expected.some(
		(/** @type {{ page: string, viewport?: string, match: string }} */ e) =>
			(e.page === '*' || e.page === path) &&
			(!e.viewport || e.viewport === viewport) &&
			line.includes(e.match),
	);
}

/**
 * One page: its first paint with the scripts held back, then what hydration changed.
 * @param {import('playwright').BrowserContext} context
 * @param {string} path
 */
async function check(context, path) {
	const page = await context.newPage();
	const errors = [];
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	page.on('console', (m) => {
		if (m.type() === 'error') errors.push(`console: ${m.text()}`);
	});
	/** @type {() => void} */ let release = () => {};
	const gate = new Promise((r) => (release = r));
	// SvelteKit's chunks, or Next's when recording upstream.
	await page.route(/\/(_app\/immutable|_next\/static)\/.*\.js(\?.*)?$/, async (route) => {
		await gate;
		await route.continue();
	});
	await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
	// Fonts land before hydration often enough; wait so a font swap isn't read as a snap.
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(100);
	await page.evaluate(record);
	release();
	await page.waitForLoadState('networkidle');
	await settle(page);
	const found = [...errors, ...(await page.evaluate(compare))];
	await page.close();
	return found;
}

const MAC_UA =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const browser = await chromium.launch({
	executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
});
const report = {};
let failures = 0;
const viewports = opts.viewport?.length ? opts.viewport : Object.keys(VIEWPORTS);
for (const viewport of viewports) {
	// A Mac, as the site's own guess: the prerendered pages draw ⌘ key caps (DIVERGENCES.md,
	// command-menu), and upstream reads the request's user agent. Off a Mac both sides swap the
	// caps to Ctrl once the page is up, which would hide a real change on those nodes.
	const context = await browser.newContext({
		viewport: VIEWPORTS[viewport],
		reducedMotion: 'no-preference',
		userAgent: MAC_UA,
	});
	await context.addInitScript(() => {
		Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' });
		Object.defineProperty(navigator, 'userAgentData', {
			get: () => ({ platform: 'macOS', mobile: false, brands: [] }),
		});
	});
	await context.addInitScript(install);
	const paths = await pages();
	/** @type {Map<string, string[]>} */
	const results = new Map();
	// Pages run a few at a time, each in its own tab. Every reading waits for its page to settle,
	// so a busier machine is slower, not wrong.
	let next = 0;
	const worker = async () => {
		while (next < paths.length) {
			const path = paths[next++];
			results.set(path, await check(context, path));
			if (opts.record) console.log(`  ${viewport} ${path}: ${results.get(path)?.length}`);
		}
	};
	await Promise.all(Array.from({ length: Number(opts.jobs) }, worker));
	for (const path of paths) {
		const found = results.get(path) ?? [];
		const key = `${viewport} ${path}`;
		if (opts.record) {
			report[key] = found;
			continue;
		}
		const excuse = upstreamPool(key);
		const unexpected = found.filter((line) => {
			if (excuse(line)) return false;
			return !isExpected(viewport, path, line);
		});
		report[key] = { found, unexpected };
		failures += unexpected.length;
		const mark = unexpected.length ? '✗' : '✓';
		console.log(
			`${mark} ${viewport} ${path}${found.length ? ` (${found.length} found, ${unexpected.length} unexpected)` : ''}`,
		);
		for (const line of unexpected) console.log(`    ${line}`);
	}
	await context.close();
}
await browser.close();
if (opts.record) {
	mkdirSync(dirname(opts.baseline), { recursive: true });
	const { sha } = JSON.parse(
		readFileSync(new URL('../.upstream/state.json', import.meta.url), 'utf8'),
	);
	writeFileSync(opts.baseline, JSON.stringify({ sha, pages: report }, null, '\t') + '\n');
	console.log(`Recorded upstream at ${sha} into ${opts.baseline}.`);
	process.exit(0);
}
if (opts.json) {
	mkdirSync(dirname(opts.json), { recursive: true });
	writeFileSync(opts.json, JSON.stringify(report, null, 2));
}
console.log(
	failures
		? `\n${failures} unexpected change(s) on hydration.`
		: '\nNo unexpected change on hydration.',
);
process.exit(failures ? 1 : 0);
