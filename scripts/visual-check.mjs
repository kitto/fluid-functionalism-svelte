// Screenshot comparison and motion trace comparison for the five probes: fluid hover, button,
// dialog, dropdown and ask-user-questions. Our own check (upstream has none like it).
//
// Both run against a recording of upstream's site built at the pinned sha
// (.upstream/state.json), kept in tests/visual/upstream/ with the sha it was made at:
//
//   node scripts/visual-check.mjs --url <upstream origin> --record
//       Records each preview's screenshot and each case's per-frame trace into the baseline.
//       Run it after a re-pin, against `npm ci && next build && next start` in an upstream
//       checkout at the new sha.
//
//   node scripts/visual-check.mjs --url <our origin> [--json out.json] [--only shots|traces]
//       Takes the same screenshots and traces here and compares them with the baseline.
//       Exits 1 on any FAIL.
//
// Both take --baseline <dir> for a recording kept elsewhere. CI records upstream on its own
// runner and compares with that: text antialiasing differs from machine to machine, so a
// screenshot recorded on one fails on another wherever there is text.
//
// Screenshots: every preview stage ([data-preview-stage]) on the probe pages, taken with
// animations finished. A stage passes when its size is within SIZE_PX of upstream's and at
// most SHOT_RATIO of its pixels differ by more than PIXEL_DELTA in any channel.
//
// Traces: a sampler records, on every frame after a scripted action, the rendered opacity
// (its own times its ancestors'), the box (relative to the preview stage, so the docs chrome
// around it does not count; the viewport for a popup centred in it, like a dialog) and, where a case asks, the background colour of each element
// a case watches. Ours passes when, at every frame, each value lies within the channel's
// tolerance of the range upstream's curve covers within TIME_SLACK_MS of that moment: a wrong
// spring, a missing exit or a missing layout animation leaves that tube, while a frame of
// scheduling difference (React commits a frame after Svelte does) stays inside it. Each curve
// is timed from its own first movement, so a slow machine that takes longer to mount a popup
// does not shift it; a start more than START_SLACK_MS off upstream's fails on its own. An
// element that leaves at full opacity where upstream's faded first is reported as a cut.
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values: opts } = parseArgs({
	options: {
		url: { type: 'string' },
		record: { type: 'boolean', default: false },
		json: { type: 'string' },
		only: { type: 'string' },
		baseline: { type: 'string', default: 'tests/visual/upstream' },
		out: { type: 'string', default: 'test-results/visual' },
	},
});
if (!opts.url) {
	console.error(
		'usage: visual-check.mjs --url <origin> [--record] [--json out.json] [--only shots|traces]',
	);
	process.exit(2);
}
// A recording is of one sha, whole: half of it re-recorded would sit under a pin the other
// half was not made at.
if (opts.record && opts.only) {
	console.error('--record takes both screenshots and traces: drop --only.');
	process.exit(2);
}
const origin = opts.url.replace(/\/+$/, '');
const baseDir = opts.baseline;
const outDir = opts.out;
// A comparison writes each current screenshot and trace into --out before it reads the
// recording, so one directory for both would compare every recording with itself.
if (!opts.record && resolve(baseDir) === resolve(outDir)) {
	console.error('--baseline and --out are the same directory: pass a separate --out.');
	process.exit(2);
}
mkdirSync(opts.record ? baseDir : outDir, { recursive: true });

// The recording has to be of the sha this repo is pinned to, or the check compares against
// the wrong upstream.
const pinned = JSON.parse(readFileSync('.upstream/state.json', 'utf8')).sha;
const pinFile = join(baseDir, 'pin.json');
if (opts.record) {
	// Unpinned until the whole recording succeeds (see the end of this file): a run that fails
	// half way leaves files of two shas, and no pin to vouch for them.
	rmSync(pinFile, { force: true });
} else {
	const recorded = existsSync(pinFile) ? JSON.parse(readFileSync(pinFile, 'utf8')).sha : null;
	if (recorded !== pinned) {
		console.error(
			`The upstream recording is of ${recorded ?? 'no sha'}, but the pin is ${pinned}. Record it again (see the top of this file).`,
		);
		process.exit(1);
	}
}

const VIEWPORT = { width: 1440, height: 900 };
const SIZE_PX = 2;
const PIXEL_DELTA = 48;
const SHOT_RATIO = 0.005;
const TIME_SLACK_MS = 20;
const EDGE_OPACITY = 0.3;
const START_SLACK_MS = 250;
const TOL = { o: 0.06, x: 3, y: 3, w: 3, h: 3, bg: 16 };

const PAGES = [
	'/docs/button',
	'/docs/dialog',
	'/docs/dropdown',
	'/docs/ask-user-questions',
	'/docs/badge',
	'/docs/banner',
	'/docs/switch',
	'/docs/slider',
	'/docs/breadcrumb',
	'/docs/color-picker',
	'/docs/tooltip',
	'/docs/card',
	'/docs/carousel-dots',
	'/docs/checkbox',
	'/docs/checkbox-group',
	'/docs/code-block',
	'/docs/command-menu',
	'/docs/context-menu',
	'/docs/field',
	'/docs/input',
	'/docs/input-copy',
	'/docs/input-group',
	'/docs/radio-group',
	'/docs/select',
	'/docs/combobox',
	'/docs/textarea',
	'/docs/thinking-indicator',
	'/docs/fluid-hover',
	'/docs/table',
	'/docs/accordion',
	'/docs/chat-message',
	'/docs/thinking-steps',
	'/docs/input-message',
	'/docs/calendar',
	'/docs/date-picker',
	'/docs/data-table',
	'/docs/sizes',
	'/docs/skill',
	'/docs/surfaces',
	'/docs/typography',
];

// Upstream's sections this site leaves out for now, as "<path> <heading>".
const PENDING = [
	// The playgrounds are not in version 1.
	'/docs/button Playground',
	'/docs/dropdown Playground',
	'/docs/ask-user-questions Playground',
	'/docs/card Playground',
	'/docs/banner Playground',
	'/docs/breadcrumb Playground',
	'/docs/accordion Playground',
	'/docs/combobox Playground',
	'/docs/input-message Playground',
	'/docs/calendar Playground',
	'/docs/date-picker Playground',
	'/docs/command-menu Playground',
	'/docs/data-table Playground',
	// PENDING(highlight): the site has no Shiki highlighter yet.
	'/docs/code-block Highlighted',
];

// Previews that keep moving on their own, so no two screenshots of one agree, on either site:
// a scripted cursor that loops while the preview is on screen, the thinking glyph's
// endless morph, and the carousel pill filling on autoplay.
const LIVE = [
	'/docs/fluid-hover Blink or glide',
	'/docs/thinking-indicator Basic',
	'/docs/carousel-dots Autoplay',
	// Streamed steps that play while the preview is on screen.
	'/docs/thinking-steps Streaming',
	'/docs/thinking-steps Streaming Text',
	'/docs/thinking-steps With Images',
	'/docs/thinking-steps Full Example',
	// A reply paused mid-think: its ThinkingIndicator cycles through its words.
	'/docs/input-message Queued messages',
	// One preview of a section, by its index: the weight demo's scripted cursor loops, and the
	// steady-numbers count climbs and starts over, while each is on screen.
	'/docs/typography 5 tweaks 0',
	'/docs/typography 5 tweaks 1',
	// Each example's scripted cursor plays the generic side, then the skill side, on a loop.
	'/docs/skill Examples',
];

// Previews that show a picture of this site's own in place of upstream's (upstream's sample
// photo is not ours to ship). Their images are masked in both screenshots, on record too, so
// everything around them is still compared.
const OWN_ART = ['/docs/chat-message Attachments', '/docs/input-message Attachments'];

// Pages whose previews draw today's month (calendars), so a recording matches only on the day
// it was made: both sites prerender today at build time, and a faked clock would fail their
// hydration. CI records and compares on one day; a local recording from another day reports
// these previews as DATED instead of comparing them.
const DATED = ['/docs/calendar', '/docs/date-picker'];
const today = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// In-page sampler
// ---------------------------------------------------------------------------

/**
 * Runs in the page. Samples every element matching `selector` inside the `stage`th preview
 * stage (or the whole document for portaled popups) on every frame for `ms` after the first
 * `on` event, caught in the capture phase so the clock starts before any handler reacts.
 * @param {{ stage: number, selector: string, portaled: boolean, viewport: boolean, on: string, ms: number, bg: boolean }} o
 */
function arm({ stage, selector, portaled, viewport, on, ms, bg }) {
	const stageEl = document.querySelectorAll('[data-preview-stage]')[stage];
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
		return op;
	};
	// Chromium serializes a computed color as rgb(), color(srgb …) in 0–1 channels, or oklab()
	// out of a color-mix: a canvas pixel puts every one of them in 0–255 sRGB bytes.
	const paint = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext(
		'2d',
		{ willReadFrequently: true },
	);
	/** @param {string} c */
	const rgba = (c) => {
		if (!paint) return [0, 0, 0, 0];
		paint.clearRect(0, 0, 1, 1);
		paint.fillStyle = c;
		paint.fillRect(0, 0, 1, 1);
		return [...paint.getImageData(0, 0, 1, 1).data];
	};
	/** @type {{ t0: number | null, frames: Array<[number, Array<null | Record<string, unknown>>]>, done: boolean }} */
	const state = { t0: null, frames: [], done: false };
	/** @type {any} */ (window).__vc = state;
	if (!stageEl) {
		state.done = true;
		return false;
	}
	addEventListener(on, () => (state.t0 ??= performance.now()), { capture: true, once: true });
	const armedAt = performance.now();
	const tick = () => {
		const now = performance.now();
		const origin = viewport ? { x: 0, y: 0 } : stageEl.getBoundingClientRect();
		const root = portaled ? document : stageEl;
		const els = [...root.querySelectorAll(selector)];
		state.frames.push([
			now,
			els.map((el) => {
				if (!visible(el)) return null;
				const r = el.getBoundingClientRect();
				/** @type {Record<string, unknown>} */
				const s = {
					o: opacity(el),
					x: r.x - origin.x,
					y: r.y - origin.y,
					w: r.width,
					h: r.height,
				};
				if (bg) s.bg = rgba(getComputedStyle(el).backgroundColor);
				return s;
			}),
		]);
		const from = state.t0 ?? armedAt;
		if (now - from < ms && now - armedAt < 5000) requestAnimationFrame(tick);
		else state.done = true;
	};
	requestAnimationFrame(tick);
	return true;
}

// ---------------------------------------------------------------------------
// Cases
// ---------------------------------------------------------------------------

const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_PATH || process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
	// Grayscale, unhinted text everywhere. Where the system asks for subpixel (LCD) text, as
	// Ubuntu's does, Chromium draws it on plain layers and grayscale on composited ones, so
	// a layer one site promotes and the other doesn't would fail every screenshot with text.
	args: ['--disable-lcd-text', '--font-render-hinting=none'],
});
const context = await browser.newContext({
	viewport: VIEWPORT,
	deviceScaleFactor: 1,
	colorScheme: 'light',
	reducedMotion: 'no-preference',
});
const page = await context.newPage();
/** @type {string[]} */
let errors = [];
page.on('pageerror', (error) => errors.push(String(error).split('\n')[0]));
page.on('console', (message) => {
	// Upstream's build asks for Vercel's analytics scripts, which only exist when deployed.
	if (message.location().url.includes('/_vercel/')) return;
	if (message.type() === 'error') errors.push(message.text().split('\n')[0]);
});

/** @param {string} path */
const go = async (path) => {
	await page.goto(origin + path, { waitUntil: 'networkidle' });
	await page.evaluate(() => document.fonts.ready);
	// Hydration and entrance animations settle after the network does.
	await page.waitForTimeout(1500);
};
/** @param {number} n */
const stage = (n) => page.locator('[data-preview-stage]').nth(n);
/**
 * Names each preview stage on the page by the section heading above it, with its place under
 * that heading ("Basic 0"), so the two sites' stages line up even where one has a section the
 * other leaves out.
 * @returns {Promise<string[]>}
 */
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
/** @param {string} section */
const stageIndex = async (section) => {
	const i = (await stageKeys()).indexOf(`${section} 0`);
	if (i < 0) throw new Error(`no preview under "${section}"`);
	return i;
};
/** @param {import('playwright').Locator} l */
const center = async (l) => {
	const b = await l.boundingBox();
	if (!b) throw new Error('not on screen');
	return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
/** @param {import('playwright').Locator} l */
const moveTo = async (l) => {
	const c = await center(l);
	await page.mouse.move(c.x, c.y);
};
/** @param {import('playwright').Locator} st */
const settle = async (st) => {
	await st.scrollIntoViewIfNeeded();
	await page.mouse.move(2, 2);
	await page.waitForTimeout(400);
};

// A tooltip's bubble. Radix draws the content a second time, clipped, for screen readers;
// that copy is left out.
const BUBBLE = '.bg-foreground:not([style*="clip"] *)';

/**
 * A scripted interaction. `before` sets the scene, the sampler arms, then `act` runs; the
 * clock starts at the first `on` event. `changes` reads something the action has to change (a
 * question's title), before the action and after the trace: a trace of identical frames can't
 * tell that apart on its own. `expect` is what `changes` must read after, when any change
 * isn't enough (the next question, not just another one).
 * @typedef {{ name: string, path: string, section: string, selector: string,
 *   portaled?: boolean, viewport?: boolean, bg?: boolean, on: string, ms: number,
 *   before?: (st: import('playwright').Locator) => Promise<unknown>,
 *   act: (st: import('playwright').Locator) => Promise<unknown>,
 *   changes?: (st: import('playwright').Locator) => Promise<string>, expect?: string }} TraceCase
 */
/** @type {TraceCase[]} */
const TRACES = [
	{
		name: 'fluid-hover: pill slides between items',
		path: '/docs/dropdown',
		section: 'Basic',
		selector: '[data-slot="fluid-hover-highlight"]',
		on: 'pointermove',
		ms: 600,
		before: async (st) => {
			await settle(st);
			await moveTo(st.locator('[role^="menuitem"]').nth(0));
			await page.waitForTimeout(600);
		},
		act: (st) => moveTo(st.locator('[role^="menuitem"]').nth(2)),
	},
	{
		name: 'fluid-hover: pill leaves the list',
		path: '/docs/dropdown',
		section: 'Basic',
		selector: '[data-slot="fluid-hover-highlight"]',
		on: 'pointermove',
		ms: 500,
		before: async (st) => {
			await settle(st);
			await moveTo(st.locator('[role^="menuitem"]').nth(1));
			await page.waitForTimeout(600);
		},
		act: () => page.mouse.move(2, 2),
	},
	{
		name: 'button: hover fill',
		path: '/docs/button',
		section: 'Variants',
		selector: 'button span.absolute',
		bg: true,
		on: 'pointermove',
		ms: 400,
		before: settle,
		act: (st) => moveTo(st.getByRole('button').first()),
	},
	{
		name: 'dropdown: opens',
		path: '/docs/dropdown',
		section: 'Triggered menu',
		selector: '[role="menu"]',
		portaled: true,
		on: 'pointerdown',
		ms: 600,
		before: settle,
		act: (st) => st.getByRole('button', { name: 'Open menu' }).click(),
	},
	{
		name: 'dropdown: closes on Escape',
		path: '/docs/dropdown',
		section: 'Triggered menu',
		selector: '[role="menu"]',
		portaled: true,
		on: 'keydown',
		ms: 500,
		before: async (st) => {
			await settle(st);
			await st.getByRole('button', { name: 'Open menu' }).click();
			await page.waitForTimeout(700);
		},
		act: () => page.keyboard.press('Escape'),
	},
	{
		name: 'dialog: opens',
		path: '/docs/dialog',
		section: 'Basic',
		selector: '[role="dialog"]',
		portaled: true,
		viewport: true,
		on: 'pointerdown',
		ms: 700,
		before: settle,
		act: (st) => st.getByRole('button', { name: 'Open dialog' }).click(),
	},
	{
		name: 'dialog: closes on Escape',
		path: '/docs/dialog',
		section: 'Basic',
		selector: '[role="dialog"]',
		portaled: true,
		viewport: true,
		on: 'keydown',
		ms: 600,
		before: async (st) => {
			await settle(st);
			await st.getByRole('button', { name: 'Open dialog' }).click();
			await page.waitForTimeout(800);
		},
		act: () => page.keyboard.press('Escape'),
	},
	{
		name: 'ask-user-questions: option hover pill',
		path: '/docs/ask-user-questions',
		section: 'Multiple questions',
		selector: '[data-slot="fluid-hover-highlight"]',
		on: 'pointermove',
		ms: 600,
		before: async (st) => {
			await settle(st);
			await page.waitForTimeout(1200);
			await moveTo(st.getByRole('radio').nth(0));
			await page.waitForTimeout(600);
		},
		act: (st) => moveTo(st.getByRole('radio').nth(2)),
	},
	{
		name: 'ask-user-questions: answer moves to the next question',
		path: '/docs/ask-user-questions',
		section: 'Multiple questions',
		selector: '[role="radiogroup"], [role="radio"]',
		on: 'pointerdown',
		ms: 900,
		before: async (st) => {
			await settle(st);
			await page.waitForTimeout(1200);
		},
		act: (st) => st.getByRole('radio').nth(1).click(),
		// The next question's title replaces this one's: the second, not any other.
		expect: 'Which tool do you use most?',
		changes: (st) =>
			st
				.getByRole('radiogroup')
				.first()
				.evaluate(
					(group) =>
						document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent ?? '',
				),
	},
	{
		name: 'switch: thumb slides when toggled',
		path: '/docs/switch',
		section: 'Basic',
		selector: '[role="switch"], [role="switch"] > span',
		bg: true,
		on: 'pointerdown',
		ms: 700,
		before: settle,
		act: (st) => st.getByRole('switch').click(),
	},
	{
		name: 'tooltip: opens on hover',
		path: '/docs/tooltip',
		section: 'Basic',
		selector: BUBBLE,
		portaled: true,
		on: 'pointermove',
		ms: 700,
		before: settle,
		act: (st) => moveTo(st.getByRole('button')),
	},
	{
		name: 'tooltip: group bubble glides to the next trigger',
		path: '/docs/tooltip',
		section: 'Group',
		selector: BUBBLE,
		portaled: true,
		on: 'pointermove',
		ms: 700,
		before: async (st) => {
			await settle(st);
			await moveTo(st.getByRole('button').nth(0));
			await page.waitForTimeout(900);
		},
		act: (st) => moveTo(st.getByRole('button').nth(2)),
	},
	{
		name: 'fluid-hover: nearest highlight glides down the list',
		path: '/docs/fluid-hover',
		section: 'Show the math',
		selector: '[data-slot="fluid-hover-highlight"]',
		on: 'pointermove',
		ms: 600,
		before: async (st) => {
			await settle(st);
			await moveTo(st.getByRole('button', { name: 'Inbox' }));
			await page.waitForTimeout(700);
		},
		act: (st) => moveTo(st.getByRole('button', { name: 'Archive' })),
	},
	{
		name: 'card: highlight moves across the grid',
		path: '/docs/card',
		section: 'Grid: 2-D fluid hover',
		selector: '[data-slot="fluid-hover-highlight"]',
		on: 'pointermove',
		ms: 600,
		before: async (st) => {
			await settle(st);
			await moveTo(st.locator('[data-slot="card-title"]').nth(0));
			await page.waitForTimeout(700);
		},
		act: (st) => moveTo(st.locator('[data-slot="card-title"]').nth(3)),
	},
	{
		name: 'checkbox-group: checking a neighbour grows the block',
		path: '/docs/checkbox-group',
		section: 'Basic',
		selector: '[data-slot="selection-fill"], [role="checkbox"] svg',
		on: 'pointerdown',
		ms: 900,
		before: settle,
		act: (st) => st.getByRole('checkbox', { name: 'Bananas' }).click(),
	},
	{
		name: 'radio-group: selection springs to the new row',
		path: '/docs/radio-group',
		section: 'Basic',
		selector: '.bg-active, [role="radio"] .bg-foreground',
		on: 'pointerdown',
		ms: 900,
		before: settle,
		act: (st) => st.getByRole('radio', { name: 'Option C' }).click(),
	},
	{
		name: 'select: opens',
		path: '/docs/select',
		section: 'Basic',
		selector: '[role="listbox"]',
		portaled: true,
		on: 'pointerdown',
		ms: 600,
		before: settle,
		act: (st) => st.getByRole('combobox').click(),
	},
	{
		name: 'select: a pick holds, then closes',
		path: '/docs/select',
		section: 'Basic',
		selector: '[role="listbox"], [role="listbox"] .bg-active',
		portaled: true,
		on: 'pointerdown',
		ms: 900,
		before: async (st) => {
			await settle(st);
			await st.getByRole('combobox').click();
			await page.waitForTimeout(700);
		},
		act: () => page.getByRole('option', { name: 'Banana' }).click(),
	},
	{
		name: 'calendar: highlight glides to another day',
		path: '/docs/calendar',
		section: 'Single',
		selector: '[data-slot="fluid-hover-highlight"]',
		on: 'pointermove',
		ms: 600,
		before: async (st) => {
			await settle(st);
			await moveTo(st.getByRole('button', { name: /\b10th\b/ }));
			await page.waitForTimeout(700);
		},
		act: (st) => moveTo(st.getByRole('button', { name: /\b19th\b/ })),
	},
	{
		name: 'calendar: next month slides in',
		path: '/docs/calendar',
		section: 'Single',
		selector: '[data-slot="calendar-weeks"], [data-slot="calendar-weeks"] > [role="rowgroup"]',
		on: 'pointerdown',
		ms: 900,
		// A month change there and back first: the first one on a fresh page also compiles
		// and lays out code neither site runs again, and upstream's frames stall on it, so the
		// recording's start depended on that, not on the slide.
		before: async (st) => {
			await settle(st);
			await st.getByRole('button', { name: /next month/i }).click();
			await page.waitForTimeout(900);
			await st.getByRole('button', { name: /previous month/i }).click();
			await page.waitForTimeout(900);
		},
		act: (st) => st.getByRole('button', { name: /next month/i }).click(),
	},
	{
		name: 'calendar: range band follows the pointer',
		path: '/docs/calendar',
		section: 'Range',
		selector: '[data-slot="calendar-range-band"], [data-slot="fluid-hover-highlight"]',
		on: 'pointermove',
		ms: 700,
		before: async (st) => {
			await settle(st);
			await st
				.getByRole('button', { name: /\b10th\b/ })
				.first()
				.click();
			await moveTo(st.getByRole('button', { name: /\b12th\b/ }).first());
			await page.waitForTimeout(700);
		},
		act: (st) => moveTo(st.getByRole('button', { name: /\b20th\b/ }).first()),
	},
	{
		name: 'date-picker: popover opens',
		path: '/docs/date-picker',
		section: 'Date',
		selector: '[data-slot="date-picker-popup"]',
		portaled: true,
		on: 'pointerdown',
		ms: 600,
		// An open and close first: upstream's first open on a fresh page also mounts and lays
		// out the month for the first time, and how many frames that stall swallowed decided
		// its recording's first frames (opacity 0.2 to 0.9 one frame in), not the motion.
		before: async (st) => {
			await settle(st);
			await st.locator('[data-slot="date-picker-trigger"]').click();
			await page.waitForTimeout(700);
			await page.keyboard.press('Escape');
			await page.waitForTimeout(900);
		},
		act: (st) => st.locator('[data-slot="date-picker-trigger"]').click(),
	},
	{
		name: 'date-picker: a pick holds, then closes',
		path: '/docs/date-picker',
		section: 'Date',
		selector:
			'[data-slot="date-picker-popup"], [data-slot="date-picker-popup"] [data-slot="fluid-hover-highlight"]',
		portaled: true,
		on: 'pointerdown',
		ms: 900,
		// The pointer rests on the day before the press, so the highlight's glide to it is over
		// when recording starts. Upstream re-renders the whole month on that hover (50-100ms of
		// script here), and how much of the glide that stall swallowed decided the recording's
		// first frames rather than the motion. The glide has its own case on /docs/calendar.
		before: async (st) => {
			await settle(st);
			await st.locator('[data-slot="date-picker-trigger"]').click();
			await page.waitForTimeout(700);
			await moveTo(
				page.locator('[data-slot="date-picker-popup"]').getByRole('button', { name: /\b20th\b/ }),
			);
			await page.waitForTimeout(700);
		},
		act: () =>
			page
				.locator('[data-slot="date-picker-popup"]')
				.getByRole('button', { name: /\b20th\b/ })
				.click(),
	},
	{
		name: 'combobox: opens',
		path: '/docs/combobox',
		section: 'Basic',
		selector: '[role="listbox"]',
		portaled: true,
		on: 'pointerdown',
		ms: 600,
		before: settle,
		act: (st) => st.getByRole('combobox').click(),
	},
	{
		name: 'combobox: a pick beside a checked row grows its block',
		path: '/docs/combobox',
		section: 'Multiple selection',
		selector: '[role="listbox"] [data-slot="selection-fill"], [role="listbox"] [role="option"] svg',
		portaled: true,
		on: 'pointerdown',
		ms: 900,
		before: async (st) => {
			await settle(st);
			await st.getByRole('combobox').click();
			await page.waitForTimeout(700);
		},
		act: () => page.getByRole('option', { name: 'Remix' }).click(),
	},
	{
		name: 'combobox: a removed chip fades and the next slides into its place',
		path: '/docs/combobox',
		section: 'Multiple selection',
		selector: '[aria-label="Next.js"], [aria-label="Astro"]',
		on: 'pointerdown',
		ms: 600,
		before: settle,
		act: (st) => st.getByRole('button', { name: 'Remove Next.js' }).click(),
	},
];

// ---------------------------------------------------------------------------
// Compare
// ---------------------------------------------------------------------------

/** @typedef {Array<[number, Array<null | Record<string, any>>]>} Frames */

/**
 * The opacity of element `i` on its last frame before it first leaves, and on its first frame
 * after it first arrives (null where it does neither).
 * @param {Frames} frames
 * @param {number} i
 */
function edges(frames, i) {
	/** @type {{ exit: number | null, enter: number | null }} */
	const out = { exit: null, enter: null };
	for (let k = 1; k < frames.length; k++) {
		const prev = frames[k - 1][1][i] ?? null;
		const cur = frames[k][1][i] ?? null;
		if (out.exit === null && prev !== null && cur === null) out.exit = prev.o;
		if (out.enter === null && prev === null && cur !== null) out.enter = cur.o;
	}
	return out;
}

/**
 * When the motion starts: the first frame at or after the action where a shown element moved,
 * changed opacity or colour, or went away. An element that only appeared does not start it,
 * since how long a click takes to mount a popup is the machine's speed, not the animation.
 * @param {Frames} frames
 */
function motionStart(frames) {
	for (let k = 1; k < frames.length; k++) {
		const [t, cur] = frames[k];
		if (t < 0) continue;
		const prev = frames[k - 1][1];
		const moved = cur.some((c, i) => {
			const p = prev[i] ?? null;
			if (p === null) return false;
			if (c === null) return true;
			return Object.keys(c).some((key) =>
				key === 'bg'
					? c.bg.some((/** @type {number} */ v, /** @type {number} */ j) => v !== p.bg[j])
					: Math.abs(c[key] - p[key]) > 0.01,
			);
		});
		// The frame before the first change is where the motion began.
		if (moved) return Math.max(frames[k - 1][0], 0);
	}
	return 0;
}

/**
 * Both traces timed from their own motion start.
 * @param {Frames} frames
 * @returns {Frames}
 */
const fromMotionStart = (frames) => {
	const t0 = motionStart(frames);
	return frames.map(([t, els]) => [t - t0, els]);
};

/**
 * For each of our frames, the best upstream frame within TIME_SLACK_MS. Returns the worst
 * miss per channel and where it happened.
 * @param {Frames} oursRaw
 * @param {Frames} theirsRaw
 */
function compareFrames(oursRaw, theirsRaw) {
	/** @type {string[]} */
	const problems = [];
	const lag = motionStart(oursRaw) - motionStart(theirsRaw);
	if (Math.abs(lag) > START_SLACK_MS)
		problems.push(
			`starts ${Math.round(Math.abs(lag))}ms ${lag > 0 ? 'later' : 'sooner'} than upstream`,
		);
	const ours = fromMotionStart(oursRaw);
	const theirs = fromMotionStart(theirsRaw);
	const lastT = Math.min(ours.at(-1)?.[0] ?? 0, theirs.at(-1)?.[0] ?? 0);
	/** @type {Record<string, { miss: number, at: number, el: number }>} */
	const worst = {};
	let presenceMisses = 0;
	/** @type {number | null} */
	let firstPresenceMiss = null;
	for (const [t, els] of ours) {
		if (t < 0) continue;
		if (t > lastT) break;
		// Upstream's frames within TIME_SLACK_MS of this one, plus the frame on either side of
		// that window, so a dropped frame on a slow machine still leaves a bracket.
		const lo = theirs.findLastIndex(([u]) => u < t - TIME_SLACK_MS);
		const hi = theirs.findIndex(([u]) => u > t + TIME_SLACK_MS);
		const near = theirs.slice(Math.max(lo, 0), hi < 0 ? theirs.length : hi + 1);
		if (!near.length) continue;
		const count = Math.max(els.length, ...near.map(([, e]) => e.length));
		for (let i = 0; i < count; i++) {
			const mine = els[i] ?? null;
			const cands = near.map(([, e]) => e[i] ?? null);
			if (mine === null) {
				if (cands.every((c) => c !== null)) {
					presenceMisses++;
					firstPresenceMiss ??= t;
				}
				continue;
			}
			const present = /** @type {Array<Record<string, any>>} */ (cands.filter((c) => c !== null));
			if (!present.length) {
				presenceMisses++;
				firstPresenceMiss ??= t;
				continue;
			}
			// The curve passes through every value between the bracketing frames, so ours is
			// on it when it lies within their range.
			/** @param {number} v @param {number[]} vs */
			const outside = (v, vs) => Math.max(0, Math.min(...vs) - v, v - Math.max(...vs));
			for (const key of Object.keys(mine)) {
				const tol = TOL[/** @type {keyof typeof TOL} */ (key)];
				const off =
					key === 'bg'
						? Math.max(
								...mine.bg.map((/** @type {number} */ v, /** @type {number} */ j) =>
									outside(
										v,
										present.map((c) => c.bg[j]),
									),
								),
							)
						: outside(
								mine[key],
								present.map((c) => c[key]),
							);
				const miss = off / tol;
				if (!worst[key] || miss > worst[key].miss) worst[key] = { miss, at: Math.round(t), el: i };
			}
		}
	}
	// The popup-exit test, on both curves: the opacity an element had on its last frame before
	// it went (or its first frame after it came) should match upstream's. A cut exit leaves at
	// full opacity where upstream faded out first.
	const count = Math.max(...ours.map(([, e]) => e.length), ...theirs.map(([, e]) => e.length), 0);
	for (let i = 0; i < count; i++) {
		const a = edges(ours, i);
		const b = edges(theirs, i);
		if (b.exit !== null && a.exit !== null && a.exit - b.exit > EDGE_OPACITY)
			problems.push(
				`cut: element ${i} vanished at opacity ${a.exit.toFixed(2)}, upstream faded to ${b.exit.toFixed(2)} first`,
			);
		if (b.enter !== null && a.enter !== null && a.enter - b.enter > EDGE_OPACITY)
			problems.push(
				`popped: element ${i} appeared at opacity ${a.enter.toFixed(2)}, upstream faded in from ${b.enter.toFixed(2)}`,
			);
	}
	if (presenceMisses > 2)
		problems.push(
			`shown/hidden differs on ${presenceMisses} frames, first at ${Math.round(firstPresenceMiss ?? 0)}ms`,
		);
	for (const [key, w] of Object.entries(worst))
		if (w.miss > 1)
			problems.push(
				`${key} off by ${(w.miss * TOL[/** @type {keyof typeof TOL} */ (key)]).toFixed(key === 'o' ? 2 : 1)} at ${w.at}ms (element ${w.el}, tolerance ${TOL[/** @type {keyof typeof TOL} */ (key)]})`,
			);
	return problems;
}

/**
 * Compares two PNGs in the page with a canvas, so the check needs no image library.
 * @param {Buffer} a
 * @param {Buffer} b
 */
async function comparePngs(a, b) {
	return page.evaluate(
		async ({ a, b, delta }) => {
			/** @param {string} src */
			const load = (src) =>
				new Promise((resolve, reject) => {
					const img = new Image();
					img.onload = () => resolve(img);
					img.onerror = reject;
					img.src = src;
				});
			const [ia, ib] = /** @type {HTMLImageElement[]} */ (
				await Promise.all([load(`data:image/png;base64,${a}`), load(`data:image/png;base64,${b}`)])
			);
			const w = Math.min(ia.width, ib.width);
			const h = Math.min(ia.height, ib.height);
			/** @param {HTMLImageElement} img */
			const pixels = (img) => {
				const c = document.createElement('canvas');
				c.width = w;
				c.height = h;
				const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
				ctx.drawImage(img, 0, 0);
				return ctx.getImageData(0, 0, w, h).data;
			};
			const pa = pixels(ia);
			const pb = pixels(ib);
			let diff = 0;
			for (let i = 0; i < pa.length; i += 4) {
				const d = Math.max(
					Math.abs(pa[i] - pb[i]),
					Math.abs(pa[i + 1] - pb[i + 1]),
					Math.abs(pa[i + 2] - pb[i + 2]),
					Math.abs(pa[i + 3] - pb[i + 3]),
				);
				if (d > delta) diff++;
			}
			return { aw: ia.width, ah: ia.height, bw: ib.width, bh: ib.height, ratio: diff / (w * h) };
		},
		{ a: a.toString('base64'), b: b.toString('base64'), delta: PIXEL_DELTA },
	);
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

/** @type {Array<{ case: string, verdict: string, detail: string }>} */
const results = [];
/** @param {string} name @param {string} verdict @param {string} detail */
const report = (name, verdict, detail) => {
	results.push({ case: name, verdict, detail });
	console.error(`${verdict.padEnd(7)} ${name}  ${detail}`);
};
/** @type {Record<string, string[]>} */
const shotIndex = {};
/** @param {string} name */
const slug = (name) =>
	name
		.replace(/[^a-z0-9]+/gi, '-')
		.replace(/^-|-$/g, '')
		.toLowerCase();

/** The UTC day the baseline was recorded on, for DATED pages. */
const recordedOn = existsSync(join(baseDir, 'recorded-on.txt'))
	? readFileSync(join(baseDir, 'recorded-on.txt'), 'utf8').trim()
	: undefined;

if (opts.only !== 'traces') {
	for (const path of PAGES) {
		errors = [];
		await go(path);
		const keys = await stageKeys();
		/** @type {string[]} */
		const recorded = opts.record
			? []
			: (JSON.parse(
					existsSync(join(baseDir, 'shots.json'))
						? readFileSync(join(baseDir, 'shots.json'), 'utf8')
						: '{}',
				)[path] ?? []);
		for (const [n, key] of keys.entries()) {
			const name = `shot ${path} ${key}`;
			const file = `${slug(`${path} ${key}`)}.png`;
			if (LIVE.includes(`${path} ${key.replace(/ \d+$/, '')}`) || LIVE.includes(`${path} ${key}`)) {
				report(name, 'LIVE', 'moves on its own, not screenshotted');
				continue;
			}
			const st = stage(n);
			await st.scrollIntoViewIfNeeded();
			await page.mouse.move(2, 2);
			await page.waitForTimeout(300);
			const mask = OWN_ART.includes(`${path} ${key.replace(/ \d+$/, '')}`)
				? [st.locator('img')]
				: [];
			const png = await st.screenshot({ animations: 'disabled', caret: 'hide', mask });
			if (opts.record) {
				writeFileSync(join(baseDir, file), png);
				report(name, 'RECORD', file);
				continue;
			}
			writeFileSync(join(outDir, file), png);
			if (!recorded.includes(key)) {
				report(name, 'FAIL', 'no upstream recording for this preview');
				continue;
			}
			if (DATED.includes(path) && recordedOn !== today) {
				report(name, 'DATED', `recorded on ${recordedOn}: record upstream again today`);
				continue;
			}
			const r = await comparePngs(png, readFileSync(join(baseDir, file)));
			const sizeOff = Math.max(Math.abs(r.aw - r.bw), Math.abs(r.ah - r.bh));
			if (sizeOff > SIZE_PX) report(name, 'FAIL', `size ${r.aw}x${r.ah}, upstream ${r.bw}x${r.bh}`);
			else if (r.ratio > SHOT_RATIO)
				report(
					name,
					'FAIL',
					`${(r.ratio * 100).toFixed(2)}% of pixels differ (limit ${SHOT_RATIO * 100}%)`,
				);
			else report(name, 'PASS', `${(r.ratio * 100).toFixed(2)}% differ`);
		}
		if (opts.record) shotIndex[path] = keys;
		for (const key of recorded.filter((k) => !keys.includes(k))) {
			const section = key.replace(/ \d+$/, '');
			if (PENDING.includes(`${path} ${section}`))
				report(`shot ${path} ${key}`, 'PENDING', 'section not ported yet');
			else report(`shot ${path} ${key}`, 'FAIL', 'upstream has this preview, this site does not');
		}
		if (errors.length) report(`errors ${path}`, 'FAIL', errors.slice(0, 3).join(' | '));
	}
	if (opts.record) {
		writeFileSync(join(baseDir, 'shots.json'), JSON.stringify(shotIndex, null, '\t') + '\n');
		writeFileSync(join(baseDir, 'recorded-on.txt'), today + '\n');
	}
}

if (opts.only !== 'shots') {
	for (const c of TRACES) {
		errors = [];
		const file = `${slug(c.name)}.json`;
		if (!opts.record && DATED.includes(c.path) && recordedOn !== today) {
			report(c.name, 'DATED', `recorded on ${recordedOn}: record upstream again today`);
			continue;
		}
		try {
			await go(c.path);
			const n = await stageIndex(c.section);
			await c.before?.(stage(n));
			const ok = await page.evaluate(arm, {
				stage: n,
				selector: c.selector,
				portaled: c.portaled ?? false,
				viewport: c.viewport ?? false,
				on: c.on,
				ms: c.ms,
				bg: c.bg ?? false,
			});
			if (!ok) throw new Error(`preview ${n} not found`);
			const was = await c.changes?.(stage(n));
			await c.act(stage(n));
			await page.waitForFunction(() => /** @type {any} */ (window).__vc?.done, null, {
				timeout: 10000,
			});
			if (c.changes) {
				const now = await c.changes(stage(n));
				if (now === was) throw new Error(`still "${now}" after the action`);
				if (c.expect !== undefined && now !== c.expect)
					throw new Error(`"${now}" after the action, not "${c.expect}"`);
			}
			/** @type {{ t0: number | null, frames: Frames }} */
			const { t0, frames } = await page.evaluate(() => /** @type {any} */ (window).__vc);
			if (t0 === null) throw new Error(`no ${c.on} after arming`);
			/** @type {Frames} */
			// From the last frame before the action, so an exit's starting opacity is on record.
			const start = Math.max(frames.findIndex(([t]) => t >= t0) - 1, 0);
			const trace = frames
				.slice(start)
				.map(([t, els]) => [
					Math.round((t - t0) * 10) / 10,
					els.map((s) =>
						s === null
							? null
							: Object.fromEntries(
									Object.entries(s).map(([k, v]) => [
										k,
										Array.isArray(v) ? v : Math.round(/** @type {number} */ (v) * 100) / 100,
									]),
								),
					),
				]);
			// Only a case whose element never showed is broken. One that showed before the action
			// and was gone from its first frame after (a cut exit) is a result to compare.
			if (!frames.some(([, els]) => els.some(Boolean)))
				throw new Error(`nothing matching ${c.selector} was on screen`);
			if (opts.record) {
				writeFileSync(join(baseDir, file), JSON.stringify(trace));
				report(c.name, 'RECORD', `${trace.length} frames`);
			} else {
				writeFileSync(join(outDir, file), JSON.stringify(trace));
				if (!existsSync(join(baseDir, file))) {
					report(c.name, 'FAIL', 'no upstream recording for this case');
				} else {
					const theirs = JSON.parse(readFileSync(join(baseDir, file), 'utf8'));
					const problems = compareFrames(trace, theirs);
					report(
						c.name,
						problems.length ? 'FAIL' : 'PASS',
						problems.join('; ') || `${trace.length} frames`,
					);
				}
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			report(c.name, 'FAIL', `script error: ${message.split('\n')[0]}`);
		}
		if (errors.length) report(`errors ${c.name}`, 'FAIL', errors.slice(0, 3).join(' | '));
	}
}

await browser.close();

const failed = results.filter((r) => r.verdict === 'FAIL');
console.log(`## Visual check\n`);
console.log(`| Case | Verdict | Detail |\n|---|---|---|`);
for (const r of results)
	console.log(`| ${r.case} | ${r.verdict} | ${r.detail.replace(/\|/g, '\\|')} |`);
console.log(`\n${results.length - failed.length} of ${results.length} passed.`);
if (opts.json) writeFileSync(opts.json, JSON.stringify({ results }, null, 2));
if (opts.record) {
	if (failed.length)
		console.error('The recording failed, so it is left unpinned: fix it and record again.');
	else writeFileSync(pinFile, JSON.stringify({ sha: pinned }, null, '\t') + '\n');
}
process.exit(failed.length ? 1 : 0);
