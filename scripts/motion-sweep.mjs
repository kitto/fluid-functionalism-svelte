// Motion sweep: every interactive control in every preview on the docs site, driven the same
// way on upstream's site and on ours, with the motion that follows compared frame by frame.
// The visual check (scripts/visual-check.mjs) holds hand-written cases for chosen
// interactions; this covers the rest without anyone writing a case. Our own check (upstream
// has none like it).
//
//   node scripts/motion-sweep.mjs --url <upstream origin> --record [--baseline dir]
//       Walks every preview on upstream's site at the pinned sha (`npm ci && next build &&
//       next start` in an upstream checkout). For each control it hovers, presses, types,
//       drags or keys as its role calls for, opens and walks any popup it opens, and records
//       the script it played and the per-frame trace of every element that moved.
//
//   node scripts/motion-sweep.mjs --url <our origin> [--baseline dir] [--json out.json]
//       Plays upstream's recorded script on our site and compares each step's trace with
//       upstream's (scripts/lib/trace-compare.mjs: same tolerances as the visual check's).
//       A preview with a failing step is loaded and replayed up to twice more; a step that
//       matches on a later run is FLAKY (listed, not failing; --no-retry turns this off).
//       Exits 1 on any FAIL.
//
// Both take --pages a,b to run some pages, and --shard i/n to run every n-th page from the
// i-th (CI splits the site across runners this way). Record and compare on one machine: a
// slower machine drops frames, and the comparison allows for a frame of scheduling, not more.
//
// What is sampled (scripts/lib/sweep-page.js): every shown element in the preview and in
// anything portaled out of it, named by tag, data-slot, role, aria-label and class list,
// which the port keeps byte for byte. An element that only rode along with its parent (a
// popup's contents as the popup slides) is stored as an offset from it, so each step keeps
// only the elements that moved on their own. Previews that move on their own (LIVE in
// scripts/lib/visual-pages.mjs) are skipped, and elements that move before any action
// (spinners, cycling text) are left out of the comparison.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { arm, collect, listTargets } from './lib/sweep-page.js';
import { compareFrames } from './lib/trace-compare.mjs';
import { DATED, LIVE, PENDING } from './lib/visual-pages.mjs';
/** @typedef {import('./lib/trace-compare.mjs').Frames} Frames */

const { values: opts } = parseArgs({
	options: {
		url: { type: 'string' },
		record: { type: 'boolean', default: false },
		baseline: { type: 'string', default: 'test-results/motion-upstream' },
		out: { type: 'string', default: 'test-results/motion' },
		pages: { type: 'string' },
		shard: { type: 'string' },
		json: { type: 'string' },
		again: { type: 'boolean', default: false },
		'no-retry': { type: 'boolean', default: false },
	},
});
if (!opts.url && !opts.again) {
	console.error(
		'usage: motion-sweep.mjs --url <origin> [--record] [--baseline dir] [--pages a,b] [--shard i/n] [--json out.json]',
	);
	process.exit(2);
}
const origin = (opts.url ?? '').replace(/\/+$/, '');
const baseDir = opts.baseline;
const outDir = opts.out;
if (!opts.record && resolve(baseDir) === resolve(outDir)) {
	console.error('--baseline and --out are the same directory: pass a separate --out.');
	process.exit(2);
}
mkdirSync(opts.record ? baseDir : outDir, { recursive: true });

// Every docs page with previews, home included (its tiles are live components).
const ALL_PAGES = [
	'/',
	'/docs/accordion',
	'/docs/ask-user-questions',
	'/docs/badge',
	'/docs/banner',
	'/docs/breadcrumb',
	'/docs/button',
	'/docs/calendar',
	'/docs/card',
	'/docs/carousel-dots',
	'/docs/chat-message',
	'/docs/checkbox',
	'/docs/checkbox-group',
	'/docs/code-block',
	'/docs/color-picker',
	'/docs/combobox',
	'/docs/command-menu',
	'/docs/context-menu',
	'/docs/data-table',
	'/docs/date-picker',
	'/docs/dialog',
	'/docs/dropdown',
	'/docs/field',
	'/docs/fluid-hover',
	'/docs/input',
	'/docs/input-copy',
	'/docs/input-group',
	'/docs/input-message',
	'/docs/motion',
	'/docs/radio-group',
	'/docs/reveal',
	'/docs/scrollbars',
	'/docs/select',
	'/docs/sidebar',
	'/docs/sizes',
	'/docs/skill',
	'/docs/slider',
	'/docs/surfaces',
	'/docs/switch',
	'/docs/table',
	'/docs/tabs',
	'/docs/textarea',
	'/docs/thinking-indicator',
	'/docs/thinking-steps',
	'/docs/tooltip',
	'/docs/typography',
];

let pages = opts.pages ? opts.pages.split(',').map((p) => p.trim()) : ALL_PAGES;
if (opts.shard) {
	const [i, n] = opts.shard.split('/').map(Number);
	if (!(n > 0 && i >= 0 && i < n)) {
		console.error('--shard takes i/n with 0 <= i < n');
		process.exit(2);
	}
	pages = pages.filter((_, k) => k % n === i);
}

// The recording has to be of the sha this repo is pinned to.
const pinned = JSON.parse(readFileSync('.upstream/state.json', 'utf8')).sha;
const pinFile = join(baseDir, 'pin.json');
if (opts.record) rmSync(pinFile, { force: true });
else {
	const recorded = existsSync(pinFile) ? JSON.parse(readFileSync(pinFile, 'utf8')).sha : null;
	if (recorded !== pinned) {
		console.error(
			`The upstream recording in ${baseDir} is of ${recorded ?? 'no sha'}, but the pin is ${pinned}. Record it again (see the top of this file).`,
		);
		process.exit(1);
	}
}

const VIEWPORT = { width: 1440, height: 900 };
// Sampling stops once nothing has moved for QUIET_MS (long enough for a tooltip's open delay),
// and in any case MAX_MS after the action.
const QUIET_MS = 700;
const MIN_MS = 300;
const MAX_MS = 2500;
// Controls driven per preview: the first few of each kind (three hovers along a list show
// the highlight gliding), up to MAX_TARGETS, and at most MAX_STEPS steps in all.
const PER_GROUP = 3;
const MAX_TARGETS = 8;
const MAX_STEPS = 32;
// The comparison's time window and persistence. Upstream's site compared with its own
// recording leaves the tube for a frame where a fade starts (where in a frame the input lands
// shifts the first sample by up to one), so the sweep looks two frames either side and counts
// a channel only when it is off on more than one frame. A wrong spring, duration or missing
// animation is off for many.
const SLACK_MS = 34;
const OFF_FRAMES = 2;
// And our own frame either side of each one counts as ours at that moment: on a fade that
// starts steeply from 0, one site's sample can land at its very start and the other's a
// frame in.
const OWN_MS = 18;
// Items walked in a popup a press opened.
const POPUP_ITEMS = 3;
const PRESS = new Set([
	'button',
	'link',
	'switch',
	'checkbox',
	'radio',
	'tab',
	'menuitem',
	'menuitemcheckbox',
	'menuitemradio',
	'option',
	'combobox',
	'treeitem',
]);
const ARROWS = new Set(['radio', 'tab', 'slider']);
/** @type {Record<string, string>} */
const EVENT = {
	hover: 'pointermove',
	leave: 'pointermove',
	press: 'pointerdown',
	context: 'pointerdown',
	away: 'pointerdown',
	drag: 'pointerdown',
	type: 'keydown',
	key: 'keydown',
};

// --again compares the traces a run left in --out with the recording once more, without a
// browser: for tuning the comparison, or reading a CI run's artifact.
const browser = opts.again
	? undefined
	: await chromium.launch({
			executablePath:
				process.env.CHROMIUM_PATH || process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
			args: ['--disable-lcd-text', '--font-render-hinting=none'],
		});
const context = await browser?.newContext({
	viewport: VIEWPORT,
	deviceScaleFactor: 1,
	colorScheme: 'light',
	reducedMotion: 'no-preference',
	permissions: ['clipboard-read', 'clipboard-write'],
});
// pdf.js loads its worker from jsdelivr on both sites (file-thumbnail). It is served from
// node_modules instead, at the same version, so how long a PDF thumbnail spins depends on
// this machine and not on the network (and works where the CDN is out of reach).
const pdfjs = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
const pdfjsVersion = JSON.parse(readFileSync(join(pdfjs, 'package.json'), 'utf8')).version;
await context?.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@/, (route) =>
	route.request().url().endsWith(`@${pdfjsVersion}/build/pdf.worker.min.mjs`)
		? route.fulfill({
				path: join(pdfjs, 'build/pdf.worker.min.mjs'),
				contentType: 'text/javascript',
				headers: { 'access-control-allow-origin': '*' },
			})
		: route.continue(),
);
// --again drives no page: a stand-in takes the error listener the run loop adds.
const page = /** @type {import('playwright').Page} */ (
	context ? await context.newPage() : { on() {}, off() {} }
);

/** @param {string} path */
const go = async (path) => {
	// Every page starts from the default site settings: a step on one page can pick an accent
	// or a size (cookies on both sites), and a page swept alone, in another shard or on a
	// second run has to see what it saw in the recording.
	await page.context().clearCookies();
	await page.goto(origin + path, { waitUntil: 'networkidle' });
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(1500);
};
/** @returns {Promise<string[]>} the stages by section heading, as the visual check names them */
const stageKeys = () =>
	page.evaluate(() => {
		const heads = [...document.querySelectorAll('h2')];
		/** @type {Record<string, number>} */
		const seen = {};
		return [...document.querySelectorAll('[data-preview-stage]')].map((el) => {
			const above = heads.filter(
				(h) => h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
			);
			const title = above.at(-1)?.textContent?.trim() || 'Top';
			seen[title] = (seen[title] ?? -1) + 1;
			return `${title} ${seen[title]}`;
		});
	});

/**
 * A point inside the stage's top-left corner, clear of the demo: where the pointer rests
 * between previews and where "away" clicks land.
 * @param {number} n
 */
const corner = async (n) => {
	const b = await page.locator('[data-preview-stage]').nth(n).boundingBox();
	if (!b) throw new Error('stage not on screen');
	return { x: b.x + 4, y: b.y + 4 };
};

/**
 * Puts stage n at the same place in the viewport on both sites, with nothing open and the
 * pointer at rest, so fixed layers (a dialog) sit at the same offset from it.
 * @param {number} n
 */
const prepare = async (n) => {
	await page.keyboard.press('Escape');
	await page.evaluate((n) => {
		const st = document.querySelectorAll('[data-preview-stage]')[n];
		const top = st.getBoundingClientRect().top + scrollY;
		scrollTo({ top: Math.max(top - 120, 0), behavior: 'instant' });
	}, n);
	const c = await corner(n);
	await page.mouse.move(c.x, c.y);
	await page.waitForTimeout(400);
};

/**
 * Elements that move on their own, before any action, in this preview.
 * @param {number} n
 * @returns {Promise<string[]>}
 */
const ambientOf = async (n) => {
	await page.evaluate(arm, {
		stage: n,
		on: null,
		quietMs: 0,
		minMs: 800,
		maxMs: 800,
		ambient: [],
		reset: true,
	});
	await page.waitForFunction(() => /** @type {any} */ (window).__ms?.done, null, {
		timeout: 10000,
	});
	const t = await page.evaluate(collect, { ambient: [] });
	return [...t.moved, ...Object.keys(t.rigid)];
};

/**
 * @typedef {{ role: string, name: string, n: number }} Target
 * @typedef {{ act: 'hover' | 'leave' | 'press' | 'context' | 'away' | 'drag' | 'type' | 'key', scope?: 'stage' | 'popup',
 *   target?: Target, key?: string, text?: string }} Step
 * @typedef {{ times: number[], base: Record<string, any[]>, tracks: Record<string, any[]>,
 *   rigid: Record<string, [string, number, number, number, any[]]>, moved: string[], left?: boolean }} Trace
 */

/** @param {Step} s */
const describe = (s) =>
	[
		s.act,
		s.scope === 'popup' ? 'popup' : '',
		s.target ? `${s.target.role} "${s.target.name}"${s.target.n ? ` #${s.target.n}` : ''}` : '',
		s.key ?? '',
		s.text ? `"${s.text}"` : '',
	]
		.filter(Boolean)
		.join(' ');

/**
 * Plays one step on stage n and returns what the sampler saw.
 * @param {string} path
 * @param {number} n
 * @param {Step} step
 * @param {string[]} ambient
 * @returns {Promise<Trace>}
 */
async function play(path, n, step, ambient) {
	// A toast lives on a timer (2s on the site) that runs across steps, and each site takes its
	// own time over a step: one that outlived the step that raised it would close a few frames
	// into the next step on one site and not the other. Steps start once the page has none.
	await page
		.waitForFunction(() => !document.querySelector('[data-sonner-toast]'), null, {
			timeout: 5000,
			polling: 50,
		})
		.catch(() => {});
	/** @type {{ x: number, y: number } | null} */
	let at = null;
	if (step.target) {
		const list = await page.evaluate(listTargets, {
			stage: n,
			scope: step.scope ?? 'stage',
			pick: step.target,
		});
		if (
			!list.some(
				(t) =>
					t.role === step.target?.role && t.name === step.target?.name && t.n === step.target?.n,
			)
		)
			throw new Error(
				`no ${step.target.role} "${step.target.name}"${step.target.n ? ` #${step.target.n}` : ''}`,
			);
		const el = page.locator('[data-ms-target]').first();
		await el.evaluate((e) => {
			const r = e.getBoundingClientRect();
			if (r.top < 0 || r.bottom > innerHeight)
				e.scrollIntoView({ block: 'center', behavior: 'instant' });
		});
		const b = await el.boundingBox();
		if (!b) throw new Error('target not on screen');
		at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
	}
	await page.evaluate(arm, {
		stage: n,
		on: EVENT[step.act],
		quietMs: QUIET_MS,
		minMs: MIN_MS,
		maxMs: MAX_MS,
		ambient,
	});
	// The sampler takes its first frame on the next animation frame. Act only once it has:
	// an action that lands first (a key that unmounts a popup at once) leaves no frame of
	// the state before it, and an element that was there and went looks like one that never was.
	await page.waitForFunction(() => /** @type {any} */ (window).__ms?.times.length > 0, null, {
		timeout: 5000,
		polling: 'raf',
	});
	const c = await corner(n);
	switch (step.act) {
		case 'hover':
			await page.mouse.move(/** @type {any} */ (at).x, /** @type {any} */ (at).y);
			break;
		case 'leave':
			await page.mouse.move(c.x, c.y);
			break;
		case 'press':
			await page.mouse.move(/** @type {any} */ (at).x, /** @type {any} */ (at).y);
			await page.mouse.down();
			await page.mouse.up();
			break;
		case 'context':
			await page.mouse.move(/** @type {any} */ (at).x, /** @type {any} */ (at).y);
			await page.mouse.down({ button: 'right' });
			await page.mouse.up({ button: 'right' });
			break;
		case 'away':
			await page.mouse.move(c.x, c.y);
			await page.mouse.down();
			await page.mouse.up();
			break;
		case 'drag': {
			const p = /** @type {{ x: number, y: number }} */ (at);
			await page.mouse.move(p.x, p.y);
			await page.mouse.down();
			await page.mouse.move(p.x + 60, p.y, { steps: 6 });
			await page.mouse.up();
			break;
		}
		case 'type':
			await page.keyboard.type(step.text ?? 'ab', { delay: 30 });
			break;
		case 'key':
			await page.keyboard.press(step.key ?? 'Enter');
			break;
	}
	await page.waitForFunction(() => /** @type {any} */ (window).__ms?.done, null, {
		timeout: 15000,
	});
	const trace = await page.evaluate(collect, { ambient });
	// A step that left the page (a key the site binds to the next page) has no motion to
	// compare: the page is loaded again, and the step only has to leave on both sites.
	const left = new URL(page.url()).pathname !== new URL(origin + path).pathname;
	if (left) {
		await go(path);
		await prepare(n);
	}
	return left ? { ...trace, left } : trace;
}

/**
 * The script for one preview, made on upstream's site as it is played: what each control
 * calls for, and a walk through any popup a press opens.
 * @param {string} path
 * @param {number} n
 * @param {string[]} ambient
 * @returns {Promise<Array<{ step: Step, trace?: Trace, error?: string }>>}
 */
async function explore(path, n, ambient) {
	/** @type {Array<{ step: Step, trace?: Trace, error?: string }>} */
	const done = [];
	/** @param {Step} step */
	const run = async (step) => {
		if (done.length >= MAX_STEPS) return false;
		try {
			done.push({ step, trace: await play(path, n, step, ambient) });
			return true;
		} catch (error) {
			done.push({
				step,
				error: String(error instanceof Error ? error.message : error).split('\n')[0],
			});
			return false;
		}
	};
	// Plays a step that may open a popup, then walks the popup: a hover over its first items,
	// a key down the list, and Escape (or a press outside, where Escape leaves it open).
	/** @param {Step} step */
	const opens = async (step) => {
		const popups = async () =>
			(await page.evaluate(listTargets, { stage: n, scope: 'popup' })).map(
				(p) => /** @type {const} */ ([`${p.role}|${p.name}|${p.n}`, p]),
			);
		const before = new Set((await popups()).map(([k]) => k));
		await run(step);
		const opened = (await popups()).filter(([k, p]) => !before.has(k) && p.role !== 'file');
		if (!opened.length) return;
		for (const [, p] of opened.slice(0, POPUP_ITEMS))
			await run({ act: 'hover', scope: 'popup', target: { role: p.role, name: p.name, n: p.n } });
		await run({ act: 'key', key: 'ArrowDown' });
		await run({ act: 'key', key: 'Escape' });
		if ((await popups()).some(([k]) => !before.has(k))) await run({ act: 'away' });
	};
	const all = await page.evaluate(listTargets, { stage: n, scope: 'stage' });
	/** @type {Record<string, number>} */
	const perGroup = {};
	const targets = all
		.filter((t) => t.role !== 'file')
		.filter((t) => (perGroup[t.group] = (perGroup[t.group] ?? 0) + 1) <= PER_GROUP)
		.slice(0, MAX_TARGETS);
	for (const t of targets) {
		/** @type {Target} */
		const target = { role: t.role, name: t.name, n: t.n };
		await run({ act: 'hover', target });
		const textbox = t.role === 'textbox' || t.role === 'searchbox';
		const draggable = t.role === 'slider' || /grab/.test(t.cursor);
		if (draggable) await run({ act: 'drag', target });
		else if (textbox) {
			if (await run({ act: 'press', target })) await run({ act: 'type', text: 'ab' });
		} else if (t.role === 'context-area') await opens({ act: 'context', target });
		else if (PRESS.has(t.role) && !t.away) await opens({ act: 'press', target });
		// Arrow keys only while focus is in the preview: on the page they turn it.
		const focused = await page.evaluate(
			(n) =>
				!!document.activeElement?.closest('[data-preview-stage]') &&
				document.querySelectorAll('[data-preview-stage]')[n].contains(document.activeElement),
			n,
		);
		if (ARROWS.has(t.role) && focused) await run({ act: 'key', key: 'ArrowRight' });
	}
	await run({ act: 'leave' });
	return done;
}

// ---------------------------------------------------------------------------
// Compare
// ---------------------------------------------------------------------------

/**
 * Rebuilds element `id`'s samples over a trace's frames, from its own track, its parent's
 * (for an element that only rode along), or its one steady value.
 * @param {Trace} tr
 * @param {string} id
 * @param {Map<string, Array<any[] | null>>} memo
 * @returns {Array<any[] | null>}
 */
function samplesOf(tr, id, memo) {
	const hit = memo.get(id);
	if (hit) return hit;
	/** @type {Array<any[] | null>} */
	let out;
	if (tr.tracks[id]) out = tr.tracks[id];
	else if (tr.rigid[id]) {
		const [pid, dx, dy, ratio, at0] = tr.rigid[id];
		memo.set(
			id,
			tr.times.map(() => null),
		);
		out = samplesOf(tr, pid, memo).map((p) =>
			p === null
				? null
				: [Math.round(p[0] * ratio * 100) / 100, p[1] + dx, p[2] + dy, ...at0.slice(3)],
		);
	} else if (tr.base[id]) out = tr.times.map(() => tr.base[id]);
	else out = tr.times.map(() => null);
	memo.set(id, out);
	return out;
}

/** @param {any[] | null} s */
const asSample = (s) =>
	s === null
		? null
		: { o: s[0], x: s[1], y: s[2], w: s[3], h: s[4], r: s[5], bg: s[6], fg: s[7], d: s[8] };

/** @param {string} id a readable name for an element id */
const short = (id) => {
	const popup = id.startsWith('popup ');
	const [tag, slot, role, label, classes] = id.replace(/^popup /, '').split('|');
	const cut = classes.lastIndexOf('#');
	const cls = classes.slice(0, cut);
	const nth = classes.slice(cut + 1);
	const head = slot
		? `[data-slot=${slot}]`
		: role
			? `[role=${role}]`
			: label
				? `[aria-label="${label}"]`
				: '';
	const some = cls.split(' ').filter(Boolean).slice(0, 3).join('.');
	return `${popup ? 'popup ' : ''}${tag}${head}${some ? `.${some}` : ''}${nth !== '0' ? ` #${nth}` : ''}`;
};

/**
 * @param {Trace} ours
 * @param {Trace} theirs
 * @param {Set<string>} ambient
 * @param {(id: string) => boolean} [keep] which elements to compare
 */
function compareStep(ours, theirs, ambient, keep = () => true) {
	const ids = [...new Set([...theirs.moved, ...ours.moved])].filter(
		(id) => !ambient.has(id) && keep(id),
	);
	if (!ids.length) return [];
	const mo = new Map();
	const mt = new Map();
	const threads = pairUp(ours, theirs, ids, mo, mt);
	/** @param {Trace} tr @param {Map<string, any>} memo @param {number} end @param {Map<string, Array<any[] | null>>} threads @returns {Frames} */
	const frames = (tr, memo, end, threads) => {
		const cols = ids.map((id) => threads.get(id) ?? samplesOf(tr, id, memo));
		/** @type {Frames} */
		const f = tr.times.map((t, k) => [t, cols.map((c) => asSample(c[k]))]);
		// A trace ends once nothing has moved for a while, so the shorter one holds its last
		// frame until the other ends.
		const last = f.at(-1);
		if (last && last[0] < end) f.push([end, last[1]]);
		return f;
	};
	const end = Math.max(ours.times.at(-1) ?? 0, theirs.times.at(-1) ?? 0);
	return compareFrames(
		frames(ours, mo, end, threads.mine),
		frames(theirs, mt, end, threads.upstream),
		{ names: ids.map(short), slack: SLACK_MS, frames: OFF_FRAMES, gone: true, own: OWN_MS },
	);
}

/**
 * Elements of one name are numbered in document order, frame by frame, and the two sites
 * may order a crossfade differently (Svelte mounts the incoming branch before the outgoing
 * one leaves, React after); the numbers also shift once the outgoing one unmounts. For each
 * name with several elements in play, this threads each site's elements through the frames
 * by continuity (a sample carries on from the closest one in the frame before), then pairs
 * our threads with upstream's the way that makes the traces closest. Returns the samples to
 * use in place of an id's own, for each site.
 * @param {Trace} ours
 * @param {Trace} theirs
 * @param {string[]} ids
 * @param {Map<string, any>} mo
 * @param {Map<string, any>} mt
 */
function pairUp(ours, theirs, ids, mo, mt) {
	/** @type {Map<string, Array<any[] | null>>} */
	const mine = new Map();
	/** @type {Map<string, Array<any[] | null>>} */
	const upstream = new Map();
	/** @type {Map<string, string[]>} */
	const byName = new Map();
	const all = new Set([
		...ids,
		...Object.keys(ours.tracks),
		...Object.keys(ours.rigid),
		...Object.keys(ours.base),
		...Object.keys(theirs.tracks),
		...Object.keys(theirs.rigid),
		...Object.keys(theirs.base),
	]);
	for (const id of all) {
		const name = id.slice(0, id.lastIndexOf('#'));
		if (!ids.some((m) => m.startsWith(`${name}#`))) continue;
		byName.set(name, [...(byName.get(name) ?? []), id]);
	}
	/** @param {any[] | null} x @param {any[] | null} y */
	const dist = (x, y) =>
		(x === null) !== (y === null)
			? 50
			: x && y
				? Math.abs(x[1] - y[1]) +
					Math.abs(x[2] - y[2]) +
					Math.abs(x[3] - y[3]) +
					Math.abs(x[4] - y[4]) +
					Math.abs(x[0] - y[0]) * 100
				: 0;
	/** @param {number[]} xs @returns {number[][]} */
	const perms = (xs) =>
		xs.length <= 1
			? [xs]
			: xs.flatMap((x, i) => perms(xs.filter((_, k) => k !== i)).map((p) => [x, ...p]));
	/**
	 * The pairing of a's entries with b's that costs least: every order for a few elements,
	 * the cheapest pairs first for more (a month of day cells).
	 * @param {number} n @param {(i: number, j: number) => number} cost @param {number[]} [prefer]
	 * @returns {number[]} for each b entry, the a entry paired with it
	 */
	const assign = (n, cost, prefer) => {
		if (n <= 5) {
			let best = prefer ?? Array.from({ length: n }, (_, i) => i);
			let bestCost = Infinity;
			for (const p of perms(Array.from({ length: n }, (_, i) => i))) {
				// The order kept from before wins a tie.
				let c = prefer && p.some((x, i) => x !== prefer[i]) ? 0.5 : 0;
				for (let j = 0; j < n; j++) c += cost(p[j], j);
				if (c < bestCost) {
					bestCost = c;
					best = p;
				}
			}
			return best;
		}
		const pairs = [];
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++)
				pairs.push([cost(i, j) - (prefer && prefer[j] === i ? 0.5 : 0), i, j]);
		pairs.sort((x, y) => x[0] - y[0]);
		const out = Array.from({ length: n }, () => -1);
		const taken = new Set();
		for (const [, i, j] of pairs) {
			if (out[j] !== -1 || taken.has(i)) continue;
			out[j] = i;
			taken.add(i);
		}
		return out;
	};
	/** @param {Trace} tr @param {string[]} group @param {Map<string, any>} memo */
	const thread = (tr, group, memo) => {
		const raw = group.map((id) => samplesOf(tr, id, memo));
		/** @type {Array<Array<any[] | null>>} */
		const slots = group.map(() => []);
		let prev = group.map((_, i) => i);
		for (let k = 0; k < tr.times.length; k++) {
			// Each slot carries on with the sample closest to its last one.
			if (k > 0) prev = assign(group.length, (i, j) => dist(raw[i][k], slots[j][k - 1]), prev);
			for (let j = 0; j < group.length; j++) slots[j].push(raw[prev[j]][k]);
		}
		return slots;
	};
	for (const group of byName.values()) {
		if (group.length < 2 || group.length > 80) continue;
		group.sort();
		const a = thread(ours, group, mo);
		const b = thread(theirs, group, mt);
		// How far apart two threads are: over our frames, the gap to upstream's nearest frame.
		const near = ours.times.map((t) => {
			let j = 0;
			while (j + 1 < theirs.times.length && theirs.times[j + 1] <= t) j++;
			return j;
		});
		/** @param {number} x @param {number} y */
		const cost = (x, y) => near.reduce((c, j, k) => c + dist(a[x][k], b[y][j]), 0);
		const best = assign(group.length, cost);
		group.forEach((id, i) => {
			mine.set(id, a[best[i]]);
			upstream.set(id, b[i]);
		});
	}
	return { mine, upstream };
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

// Differences known and explained (.upstream/motion.json): a "<case regex>" with its reason,
// and optionally an "<element regex>" on the element's readable name, when only those
// elements differ for a reason (upstream's site draws them with another library) and the rest
// of the step still has to match. A failure they explain is reported KNOWN and does not fail
// the run; an entry that no longer explains anything is reported STALE, to take out. A step
// that could not be played (script error) is never explained, unless its entry says
// `"scriptErrors": true`: on a page whose steps drift apart, a menu one site left closed.
/** @type {Array<{ case: string, element?: string, reason: string, scriptErrors?: boolean }>} */
const expected = JSON.parse(
	readFileSync(new URL('../.upstream/motion.json', import.meta.url), 'utf8'),
).expected;
/** @type {Set<object>} */
const matched = new Set();

/** @type {Array<{ case: string, verdict: string, detail: string }>} */
const results = [];
/** While a failing preview is replayed, its verdicts go here instead. @type {typeof results | null} */
let sink = null;
/** @param {string} name @param {string} verdict @param {string} detail */
const report = (name, verdict, detail) => {
	if (verdict === 'FAIL') {
		const broken = detail.startsWith('script error');
		const known = expected.find(
			(e) => !e.element && (!broken || e.scriptErrors) && new RegExp(e.case).test(name),
		);
		if (known) {
			matched.add(known);
			verdict = 'KNOWN';
			detail = `${detail} (${known.reason})`;
		}
	}
	if (sink) return void sink.push({ case: name, verdict, detail });
	results.push({ case: name, verdict, detail });
	if (verdict !== 'PASS') console.error(`${verdict.padEnd(7)} ${name}  ${detail}`);
};
/**
 * Compares one step and reports it. Elements an entry in .upstream/motion.json explains are
 * compared apart: their differences make the step KNOWN, never FAIL, and hide nothing else.
 * @param {string} name
 * @param {Trace} ours
 * @param {Trace} theirs
 * @param {Set<string>} ambient
 */
const judge = (name, ours, theirs, ambient) => {
	const parts = expected.filter((e) => e.element && new RegExp(e.case).test(name));
	/** @param {string} id */
	const why = (id) =>
		parts.find((e) => new RegExp(/** @type {string} */ (e.element)).test(short(id)));
	const problems = compareStep(ours, theirs, ambient, (id) => !why(id));
	if (problems.length) return report(name, 'FAIL', problems.join('; '));
	const explained = parts.length ? compareStep(ours, theirs, ambient, (id) => !!why(id)) : [];
	if (!explained.length) return report(name, 'PASS', `${ours.times.length} frames`);
	const used = parts.filter((e) =>
		explained.some((p) => new RegExp(/** @type {string} */ (e.element)).test(p)),
	);
	for (const e of used) matched.add(e);
	report(name, 'KNOWN', `${explained.join('; ')} (${used.map((e) => e.reason).join('; ')})`);
};
/**
 * Judges one step: a step that leaves the page has to leave on both sites, any other is
 * compared frame by frame.
 * @param {string} name
 * @param {Trace} trace
 * @param {Trace} theirs
 * @param {Set<string>} ambient
 */
const judgeStep = (name, trace, theirs, ambient) => {
	if (theirs.left || trace.left) {
		if (theirs.left && trace.left) report(name, 'PASS', 'left the page, as upstream does');
		else
			report(
				name,
				'FAIL',
				theirs.left
					? 'upstream left the page here, this site stayed'
					: 'left the page, upstream stays',
			);
		return;
	}
	judge(name, trace, theirs, ambient);
};
/**
 * Plays one preview's steps on this site and judges each against upstream's trace.
 * @param {string} path
 * @param {string} key
 * @param {number} n
 * @param {Array<{ step: Step, trace?: Trace, error?: string }>} steps
 * @param {Set<string>} ambient
 */
const playStage = async (path, key, n, steps, ambient) => {
	/** @type {any[]} */
	const played = [];
	for (const [i, s] of steps.entries()) {
		const name = `${path} ${key} ${i}: ${describe(s.step)}`;
		if (!s.trace) {
			played.push({ step: s.step, skipped: s.error });
			continue;
		}
		try {
			const trace = await play(path, n, { ...s.step }, [...ambient]);
			played.push({ step: s.step, trace });
			judgeStep(name, trace, s.trace, ambient);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			report(name, 'FAIL', `script error: ${message.split('\n')[0]}`);
			played.push({ step: s.step, error: message.split('\n')[0] });
		}
	}
	return played;
};
/** Runs a failing preview gets after the first. */
const RETRIES = 2;
/** @param {string} p */
const slug = (p) =>
	p
		.replace(/[^a-z0-9]+/gi, '-')
		.replace(/^-|-$/g, '')
		.toLowerCase() || 'home';
const today = new Date().toISOString().slice(0, 10);
const recordedOn = existsSync(join(baseDir, 'recorded-on.txt'))
	? readFileSync(join(baseDir, 'recorded-on.txt'), 'utf8').trim()
	: undefined;

// A freshly started server and browser run the first page's script cold (compiling, caches
// empty): its first motion lags by a frame or two, on one site and not the other. One load of
// another page first, unswept, warms both.
if (!opts.again) await go('/docs').catch(() => {});

for (const path of pages) {
	const file = `${slug(path)}.json`;
	const started = Date.now();
	/** @type {string[]} */
	let errors = [];
	const onError = (/** @type {Error} */ e) => errors.push(String(e).split('\n')[0]);
	page.on('pageerror', onError);
	try {
		if (opts.again) {
			/** @type {{ stages: Record<string, { live?: boolean, steps?: Array<{ step: Step, trace?: Trace }> }> }} */
			const theirs = JSON.parse(readFileSync(join(baseDir, file), 'utf8'));
			/** @type {{ stages: Record<string, { ambient?: string[], steps?: Array<{ step: Step, trace?: Trace, error?: string }> }>, errors?: string[] }} */
			const mine = JSON.parse(readFileSync(join(outDir, file), 'utf8'));
			errors = mine.errors ?? [];
			for (const [key, st] of Object.entries(theirs.stages)) {
				const ours = mine.stages[key];
				if (st.live) continue;
				// What the run reported stays reported: a preview it did not play, a step that
				// broke.
				if (!ours) {
					if (PENDING.includes(`${path} ${key.replace(/ \d+$/, '')}`))
						report(`${path} ${key}`, 'PENDING', 'section not ported yet');
					else report(`${path} ${key}`, 'FAIL', 'not in this run: upstream has this preview');
					continue;
				}
				const ambient = new Set([...(st.ambient ?? []), ...(ours.ambient ?? [])]);
				for (const [i, s] of (st.steps ?? []).entries()) {
					if (!s.trace) continue;
					const o = ours.steps?.[i];
					const name = `${path} ${key} ${i}: ${describe(s.step)}`;
					if (o?.trace) judgeStep(name, o.trace, s.trace, ambient);
					else
						report(name, 'FAIL', o?.error ? `script error: ${o.error}` : 'not played in this run');
				}
			}
		} else if (opts.record) {
			await go(path);
			/** @type {Record<string, any>} */
			const stages = {};
			const keys = await stageKeys();
			for (const [n, key] of keys.entries()) {
				if (
					LIVE.includes(`${path} ${key.replace(/ \d+$/, '')}`) ||
					LIVE.includes(`${path} ${key}`)
				) {
					stages[key] = { live: true };
					report(`${path} ${key}`, 'LIVE', 'moves on its own, not swept');
					continue;
				}
				await prepare(n);
				const ambient = await ambientOf(n);
				const steps = await explore(path, n, ambient);
				stages[key] = { ambient, steps };
				const broken = steps.filter((s) => s.error);
				report(
					`${path} ${key}`,
					'RECORD',
					`${steps.length - broken.length} steps${broken.length ? `, ${broken.length} could not play here: ${broken.map((s) => `${describe(s.step)} (${s.error})`).join('; ')}` : ''}`,
				);
				// A new page load for the next preview would cost more than it buys: both sites
				// get the same script, so whatever one preview leaves behind is the same on both.
			}
			writeFileSync(join(baseDir, file), JSON.stringify({ path, stages }));
		} else {
			if (!existsSync(join(baseDir, file))) {
				report(path, 'FAIL', 'no upstream recording for this page');
				continue;
			}
			if (DATED.includes(path) && recordedOn !== today) {
				report(path, 'DATED', `recorded on ${recordedOn}: record upstream again today`);
				continue;
			}
			/** @type {{ stages: Record<string, { live?: boolean, ambient?: string[], steps?: Array<{ step: Step, trace?: Trace, error?: string }> }> }} */
			const theirs = JSON.parse(readFileSync(join(baseDir, file), 'utf8'));
			await go(path);
			const keys = await stageKeys();
			/** @type {Record<string, any>} */
			const mine = {};
			for (const [key, st] of Object.entries(theirs.stages)) {
				if (st.live) {
					report(`${path} ${key}`, 'LIVE', 'moves on its own, not swept');
					continue;
				}
				const n = keys.indexOf(key);
				if (n < 0) {
					if (PENDING.includes(`${path} ${key.replace(/ \d+$/, '')}`))
						report(`${path} ${key}`, 'PENDING', 'section not ported yet');
					else report(`${path} ${key}`, 'FAIL', 'upstream has this preview, this site does not');
					continue;
				}
				await prepare(n);
				const ambient = new Set([...(st.ambient ?? []), ...(await ambientOf(n))]);
				const from = results.length;
				const played = await playStage(path, key, n, st.steps ?? [], ambient);
				// A step that fails gets two more chances (RETRIES): the page is loaded again and the
				// whole preview replayed, since a step starts where the steps before it left off. A
				// step that matches on a later run is reported FLAKY (shown, not failing); one that
				// fails every time keeps its first verdict. A loaded CI runner drops a frame now and
				// then, and a step that lands on one misses the frame of slack the comparison allows.
				const failing = results.slice(from).filter((r) => r.verdict === 'FAIL');
				for (let run = 2; run <= 1 + RETRIES && !opts['no-retry']; run++) {
					const open = failing.filter((r) => r.verdict === 'FAIL');
					if (!open.length) break;
					/** @type {typeof results} */
					const again = [];
					sink = again;
					try {
						await go(path);
						const m = (await stageKeys()).indexOf(key);
						await prepare(m);
						await playStage(path, key, m, st.steps ?? [], ambient);
					} catch {
						// A later run is only another chance: if it breaks, the first verdicts stand.
					} finally {
						sink = null;
					}
					for (const r of open) {
						const retry = again.find((x) => x.case === r.case);
						if (!retry || retry.verdict === 'FAIL') continue;
						r.verdict = 'FLAKY';
						r.detail = `failed, then ${retry.verdict === 'PASS' ? 'matched' : retry.verdict} on run ${run}: ${r.detail}`;
						console.error(`FLAKY   ${r.case}`);
					}
				}
				mine[key] = { ambient: [...ambient], steps: played };
			}
			// The page's own errors go with the traces, so --again reports them too.
			writeFileSync(join(outDir, file), JSON.stringify({ path, stages: mine, errors }));
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		report(path, 'FAIL', `script error: ${message.split('\n')[0]}`);
	}
	page.off('pageerror', onError);
	if (errors.length) report(`errors ${path}`, 'FAIL', errors.slice(0, 3).join(' | '));
	console.error(`-- ${path} ${Math.round((Date.now() - started) / 1000)}s`);
}

await browser?.close();

if (!opts.record)
	for (const e of expected) {
		// Only entries for the pages this run swept.
		const page = e.case.replace(/^\^/, '').split(' ')[0].replace(/\\/g, '');
		if (!pages.includes(page) || matched.has(e)) continue;
		report(e.case, 'STALE', 'listed in .upstream/motion.json but nothing failed here: take it out');
	}

const failed = results.filter((r) => r.verdict === 'FAIL');
const passed = results.filter((r) => r.verdict === 'PASS');
const known = results.filter((r) => r.verdict === 'KNOWN');
const flaky = results.filter((r) => r.verdict === 'FLAKY');
console.log(`## Motion sweep${opts.shard ? ` (shard ${opts.shard})` : ''}\n`);
if (opts.record) console.log(`Recorded ${results.length} previews.\n`);
else
	console.log(
		`${passed.length} steps match upstream, ${known.length} differ as listed in .upstream/motion.json, ${flaky.length} matched only on a later run, ${failed.length} fail.\n`,
	);
const shown = results.filter((r) => r.verdict !== 'PASS');
if (shown.length) {
	console.log(`| Case | Verdict | Detail |\n|---|---|---|`);
	for (const r of shown)
		console.log(`| ${r.case} | ${r.verdict} | ${r.detail.replace(/\|/g, '\\|')} |`);
}
if (opts.json) writeFileSync(opts.json, JSON.stringify({ results }, null, 2));
if (opts.record) {
	writeFileSync(join(baseDir, 'recorded-on.txt'), today + '\n');
	if (failed.length)
		console.error('The recording failed, so it is left unpinned: fix it and record again.');
	else writeFileSync(pinFile, JSON.stringify({ sha: pinned }, null, '\t') + '\n');
}
process.exit(failed.length ? 1 : 0);
