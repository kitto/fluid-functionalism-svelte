// Ported from mickadesign/fluid-functionalism scripts/deps-watch/verify-popups.mjs @ 033f95e7
// Svelte: the site has one flavor (Base UI), so there is no --flavor and no flavor cookie.
// Cases for pages that are not ported yet are listed as PENDING and skipped.
//
// Close-animation checks for the site's popups. A popup that closes should fade out, not
// vanish. Base UI 1.9 unmounted several popups the moment they closed, and nothing on the
// site showed it, so this opens each popup in headless Chromium, closes it, and watches
// what happens.
//
// A sampler records, on every frame after the close action, whether the popup is still
// rendered and its rendered opacity (the product of its own and its ancestors' opacity).
// Verdicts:
//
//   cut         gone within 30ms (or 3 frames) of the close while still at full opacity
//   stuck       still rendered 700ms after the close, or after the case's own limit
//   not opened  the popup never appeared
//   error       a page error or console error during the case
//
//   node scripts/verify-popups.mjs --url <site origin> [--json out.json]
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values: opts } = parseArgs({
	options: {
		url: { type: 'string' },
		json: { type: 'string' },
	},
});
if (!opts.url) {
	console.error('usage: verify-popups.mjs --url <site origin> [--json out.json]');
	process.exit(2);
}
const origin = opts.url.replace(/\/+$/, '');

const CUT_MS = 30;
const CUT_FRAMES = 3;
const CUT_OPACITY = 0.95;
const STUCK_MS = 700;

// Upstream's cases whose pages or components are not ported yet.
const PENDING = [
	['select: Escape', 'select'],
	['select: pick an item', 'select'],
	['tooltip: pointer leaves', 'compare-bases'],
	['uncontrolled dialog: Escape', 'compare-bases'],
	['checkbox square: two clicks', 'compare-bases'],
];

/**
 * Runs in the page. Finds the popup (the last visible match: portals mount at the end of
 * <body>), then samples it every frame until the case's stuck limit after the close action.
 * The close time is the first `on` event after arming, caught in the capture phase so it
 * lands before any handler reacts.
 * @param {{ selector: string, on: string, keepParent: boolean, stuckMs: number }} options
 */
function arm({ selector, on, keepParent, stuckMs }) {
	/** @param {Element} el */
	const visible = (el) =>
		el.isConnected &&
		el.getClientRects().length > 0 &&
		getComputedStyle(el).visibility !== 'hidden';
	/** @param {Element} el */
	const opacity = (el) => {
		let op = 1;
		for (
			/** @type {Element | null} */ let e = el;
			e && e !== document.documentElement;
			e = e.parentElement
		)
			op *= Number(getComputedStyle(e).opacity);
		return Math.round(op * 100) / 100;
	};
	const found = [...document.querySelectorAll(selector)].filter(visible);
	const target = found.at(-1);
	// The submenu case: the menu before the last one is the parent.
	const parent = keepParent ? found.at(-2) : null;
	/** @type {{ armedAt: number, closeAt: number | null, samples: Array<[number, number | null, boolean | null]>, done: boolean }} */
	const state = { armedAt: performance.now(), closeAt: null, samples: [], done: false };
	/** @type {any} */ (window).__dw = state;
	if (!target || (keepParent && !parent)) {
		state.done = true;
		return { opened: false, count: found.length };
	}
	addEventListener(on, () => (state.closeAt ??= performance.now()), {
		capture: true,
		once: true,
	});
	const tick = () => {
		const now = performance.now();
		state.samples.push([
			now,
			visible(target) ? opacity(target) : null,
			parent ? visible(parent) : null,
		]);
		const from = state.closeAt ?? state.armedAt;
		if (now - from < stuckMs + 60 && now - state.armedAt < 5000) requestAnimationFrame(tick);
		else state.done = true;
	};
	requestAnimationFrame(tick);
	return { opened: true, count: found.length };
}

/**
 * Reads the sampler once it has run its course and turns it into a verdict.
 * @param {import('playwright').Page} page
 * @param {{ opened: boolean }} armed
 * @param {{ keepParent?: boolean, stuckMs?: number }} [options]
 */
async function readout(page, armed, { keepParent = false, stuckMs = STUCK_MS } = {}) {
	if (!armed.opened) return { verdict: 'FAIL', detail: 'not opened' };
	await page.waitForFunction(() => /** @type {any} */ (window).__dw?.done, null, {
		timeout: 10000,
	});
	/** @type {{ armedAt: number, closeAt: number | null, samples: Array<[number, number | null, boolean | null]> }} */
	const { armedAt, closeAt, samples } = await page.evaluate(() => /** @type {any} */ (window).__dw);
	const t0 = closeAt ?? armedAt;
	const after = samples
		.filter(([t]) => t >= t0)
		.map(([t, op, parent]) => /** @type {const} */ ([Math.round(t - t0), op, parent]));
	const goneIdx = after.findIndex(([, op]) => op === null);
	const goneAtMs = goneIdx >= 0 ? after[goneIdx][0] : null;
	const shown = (
		goneIdx >= 0 ? samples.slice(0, samples.length - after.length + goneIdx) : samples
	).filter(([, op]) => op !== null);
	const lastOpacity = shown.at(-1)?.[1] ?? null;
	const fading = after.filter(([, op]) => op !== null).map(([, op]) => /** @type {number} */ (op));
	const minOpacity = fading.length ? Math.min(...fading) : lastOpacity;
	// Every frame up to the first one without the popup, as "ms:opacity".
	const trace = after
		.slice(0, goneIdx >= 0 ? goneIdx + 1 : 12)
		.map(([t, op]) => `${t}:${op ?? 'gone'}`)
		.join(' ');
	const result = { goneAtMs, minOpacity, trace };
	const notes = [];
	if (closeAt === null) notes.push('close event not seen, timed from arming');

	if (after.some(([t, op]) => t >= stuckMs && op !== null)) {
		return {
			...result,
			verdict: 'FAIL',
			detail: [`stuck: still rendered after ${stuckMs}ms`, ...notes].join('; '),
		};
	}
	// On a slow machine a cut lands later than 30ms but still within a frame or two of the
	// close, while a played exit renders several frames.
	if (
		goneAtMs !== null &&
		(goneAtMs <= CUT_MS || goneIdx < CUT_FRAMES) &&
		(lastOpacity ?? 1) >= CUT_OPACITY
	) {
		return {
			...result,
			verdict: 'FAIL',
			detail: [
				`cut: gone at ${goneAtMs}ms (frame ${goneIdx + 1}) at opacity ${lastOpacity ?? 1}`,
				...notes,
			].join('; '),
		};
	}
	if (keepParent && after.some(([, , parent]) => parent === false)) {
		return {
			...result,
			verdict: 'FAIL',
			detail: ['parent menu closed with the submenu', ...notes].join('; '),
		};
	}
	return {
		...result,
		verdict: 'PASS',
		detail: [`min opacity ${minOpacity}`, ...notes].join('; '),
	};
}

const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_PATH || process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
});
/** @type {Array<Record<string, unknown> & { case: string, verdict: string, detail?: string, goneAtMs?: number | null }>} */
const results = [];

const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
/** @type {string[]} */
let errors = [];
page.on('pageerror', (error) => errors.push(String(error).split('\n')[0]));
page.on('console', (message) => {
	if (message.type() === 'error') errors.push(message.text().split('\n')[0]);
});

/** @param {string} path */
const go = async (path) => {
	await page.goto(origin + path, { waitUntil: 'networkidle' });
	// Hydration and the docs chrome settle after the network does.
	await page.waitForTimeout(1200);
};
/** @param {{ selector: string, on?: string, keepParent?: boolean, stuckMs: number }} popup */
const sampler = (popup) => page.evaluate(arm, { keepParent: false, on: 'keydown', ...popup });

/**
 * Opens a popup with `open`, then closes it with `close` and reads the sampler.
 * `popup.stuckMs` overrides the stuck limit for this case.
 * @param {{ path: string, open: () => Promise<unknown>, popup: { selector: string, on?: string, stuckMs?: number }, close: () => Promise<unknown>, keepParent?: boolean }} c
 */
const closeCase = async ({ path, open, popup, close, keepParent }) => {
	const stuckMs = popup.stuckMs ?? STUCK_MS;
	await go(path);
	await open();
	await page.waitForTimeout(600);
	const armed = await sampler({ ...popup, keepParent, stuckMs });
	if (armed.opened) await close();
	return readout(page, armed, { keepParent, stuckMs });
};

/**
 * @param {string} name
 * @param {() => Promise<{ verdict: string, detail?: string, goneAtMs?: number | null }>} fn
 */
const run = async (name, fn) => {
	errors = [];
	/** @type {{ verdict: string, detail?: string, goneAtMs?: number | null }} */
	let out;
	try {
		out = await fn();
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		out = { verdict: 'FAIL', detail: `script error: ${message.split('\n')[0]}` };
	}
	if (errors.length) {
		out = {
			...out,
			verdict: 'FAIL',
			detail: [
				out.detail,
				`${errors.length} page/console error(s): ${errors.slice(0, 3).join(' | ')}`,
			]
				.filter(Boolean)
				.join('; '),
		};
	}
	const result = { case: name, ...out, errors: [...errors] };
	results.push(result);
	console.error(`${result.verdict.padEnd(7)} ${name}  ${result.detail ?? ''}`);
};

const menuTrigger = () => page.locator('[aria-haspopup="menu"]', { hasText: 'Open menu' }).first();

await run('dropdown: Escape', () =>
	closeCase({
		path: '/docs/dropdown',
		open: () => menuTrigger().click(),
		popup: { selector: '[role="menu"]' },
		close: () => page.keyboard.press('Escape'),
	}),
);

await run('dropdown: pick an item', () =>
	closeCase({
		path: '/docs/dropdown',
		open: () => menuTrigger().click(),
		popup: { selector: '[role="menu"]', on: 'pointerup' },
		close: () =>
			page.locator('[role="menu"] [role^="menuitem"]:not([aria-haspopup])').first().click(),
	}),
);

await run('submenu: ArrowLeft', () =>
	closeCase({
		path: '/docs/dropdown',
		open: async () => {
			// The first menu on the page that holds a submenu trigger.
			const subTrigger = page.locator('[role="menu"] [aria-haspopup="menu"]');
			const triggers = page.locator(
				'button[aria-haspopup="menu"], [role="button"][aria-haspopup="menu"]',
			);
			const n = await triggers.count();
			for (let i = 0; i < n; i++) {
				const trigger = triggers.nth(i);
				if (!(await trigger.isVisible())) continue;
				await trigger.scrollIntoViewIfNeeded();
				await trigger.click();
				await page.waitForTimeout(500);
				if (await subTrigger.count()) break;
				await page.keyboard.press('Escape');
				await page.waitForTimeout(300);
			}
			if (!(await subTrigger.count())) throw new Error('no menu with a submenu found');
			await subTrigger.first().focus();
			await page.keyboard.press('ArrowRight');
		},
		popup: { selector: '[role="menu"]' },
		keepParent: true,
		close: () => page.keyboard.press('ArrowLeft'),
	}),
);

await run('combobox: Escape', () =>
	closeCase({
		path: '/docs/combobox',
		open: () => page.locator('[role="combobox"]').first().click(),
		popup: { selector: '[role="listbox"]' },
		close: () => page.keyboard.press('Escape'),
	}),
);

await run('dialog: Escape', () =>
	closeCase({
		path: '/docs/dialog',
		open: () => page.locator('button', { hasText: 'Open dialog' }).first().click(),
		popup: { selector: '[role="dialog"]' },
		close: () => page.keyboard.press('Escape'),
	}),
);

// Running a command closes the menu from code, not from a dismiss gesture.
await run('command menu: run a command', () =>
	closeCase({
		path: '/docs/dialog',
		open: async () => {
			await page.keyboard.press('ControlOrMeta+k');
			await page.waitForTimeout(700);
			await page.keyboard.type('Radius');
			await page.waitForTimeout(300);
		},
		popup: { selector: '[role="dialog"]' },
		close: () => page.keyboard.press('Enter'),
	}),
);

await run('color picker: Escape', () =>
	closeCase({
		path: '/docs/color-picker',
		open: () => page.locator('button[aria-haspopup]').first().click(),
		popup: { selector: '[role="menu"], [role="dialog"]' },
		close: () => page.keyboard.press('Escape'),
	}),
);

await context.close();
await browser.close();

for (const [name, unit] of PENDING) {
	results.push({ case: name, verdict: 'PENDING', detail: `PENDING(${unit})` });
	console.error(`${'PENDING'.padEnd(7)} ${name}  PENDING(${unit})`);
}

const failed = results.filter((r) => r.verdict === 'FAIL');
/** @param {unknown} s */
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|');
const md = [
	`${results.length} cases on ${origin}, ${failed.length} failed, ${PENDING.length} pending.`,
	'',
	'| Case | Verdict | Gone at | Detail |',
	'|---|---|---|---|',
	...results.map(
		(r) =>
			`| ${r.case} | ${r.verdict} | ${r.goneAtMs == null ? '' : `${r.goneAtMs}ms`} | ${cell(r.detail)} |`,
	),
	'',
].join('\n');
process.stdout.write(md);
if (opts.json) {
	writeFileSync(
		opts.json,
		JSON.stringify({ url: origin, ranAt: new Date().toISOString(), results }, null, 2),
	);
}
process.exit(failed.length ? 1 : 0);
