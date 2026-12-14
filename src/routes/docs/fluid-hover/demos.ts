// Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ d26eb157 (the shared
// data and geometry)
// Svelte: each demo is a component of its own in this folder; this file keeps what they share.

// ---------------------------------------------------------------------------
// Fluid hover: the three demos on the /docs/fluid-hover page. Bare rows for the
// comparison and the math (nothing else competes with the mechanism), real
// components for the axes.
// ---------------------------------------------------------------------------

export const ROWS = ['Inbox', 'Drafts', 'Sent', 'Archive', 'Trash'];

// ---------------------------------------------------------------------------
// Shared bare-row pieces
// ---------------------------------------------------------------------------

export const rowClass =
	'relative z-10 flex h-9 w-full shrink-0 items-center px-3 text-left text-site-body text-foreground outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]';

/* Geometry the cursors ride: rows are h-9 (36px) in a gap-1 (4px) column
   inside p-2 (8px). The cursor turns around 2px inside the padding at both
   ends, so it spends a beat above the first row and below the last. */
const ROW_H = 36;
const ROW_GAP = 4;
const LIST_PAD = 8;
export const CURSOR_X = 120;
export const CURSOR_TOP = 2;
const CURSOR_BOTTOM = LIST_PAD * 2 + ROWS.length * ROW_H + (ROWS.length - 1) * ROW_GAP - 2;
/** One pass is three round trips, each faster than the last: reading
 *  speed, pointing speed, then a flick. Seconds per leg. */
const CURSOR_SLOW_LEG_S = 2;
const CURSOR_FAST_LEG_S = 0.8;
const CURSOR_FLICK_LEG_S = 0.3;
export const CURSOR_KEYFRAMES = [
	CURSOR_TOP,
	CURSOR_BOTTOM,
	CURSOR_TOP,
	CURSOR_BOTTOM,
	CURSOR_TOP,
	CURSOR_BOTTOM,
	CURSOR_TOP,
];
const CURSOR_LEGS_S = [
	CURSOR_SLOW_LEG_S,
	CURSOR_SLOW_LEG_S,
	CURSOR_FAST_LEG_S,
	CURSOR_FAST_LEG_S,
	CURSOR_FLICK_LEG_S,
	CURSOR_FLICK_LEG_S,
];
export const CURSOR_PASS_S = CURSOR_LEGS_S.reduce((a, b) => a + b, 0);
/** Keyframe offsets (0..1) where each leg ends. */
export const CURSOR_TIMES = CURSOR_LEGS_S.reduce<number[]>(
	(acc, leg) => [...acc, acc[acc.length - 1] + leg / CURSOR_PASS_S],
	[0],
);

/** Which row a y (in list coordinates) is inside, or null in a gap or the
 *  padding. This is what plain :hover would report. */
export function rowUnder(y: number): number | null {
	if (y < LIST_PAD) return null;
	const i = Math.floor((y - LIST_PAD) / (ROW_H + ROW_GAP));
	const within = y - LIST_PAD - i * (ROW_H + ROW_GAP) < ROW_H;
	return i < ROWS.length && within ? i : null;
}

// ---------------------------------------------------------------------------
// Demo 3: three axes, on real components
// ---------------------------------------------------------------------------

export const TAB_ITEMS = ['Library', 'Recents', 'Favorites', 'Settings'];

export const CARD_ITEMS = [
	{ title: 'Inbox', description: 'Everything new lands here.' },
	{ title: 'Drafts', description: 'Unsent, saved as you type.' },
	{ title: 'Sent', description: 'Delivered and archived.' },
	{ title: 'Trash', description: 'Emptied after 30 days.' },
];

// ---------------------------------------------------------------------------
// Demo 4: what it costs
//
// 200 rows in a scroll frame and a meter that measures, not estimates: the
// pick is the hook's own exported function timed on every move with the real
// rects, and the layout-write count watches the highlight's inline style
// while it travels.
// ---------------------------------------------------------------------------

const COST_ROW_COUNT = 200;
export const COST_ROWS = Array.from(
	{ length: COST_ROW_COUNT },
	(_, i) => `Message ${String(i + 1).padStart(3, '0')}`,
);

export interface CostMeter {
	moves: number;
	/** The longest gap between two animation frames while the pointer was
	 *  inside, in ms. Everything counts here: React, the hook, framer, paint. */
	longestFrameMs: number;
	/** Mean of the last `COST_WINDOW` picks. `performance.now()` is coarsened
	 *  to 0.1ms in most browsers, so one reading is 0 or 0.1; the mean over a
	 *  window is the honest number. */
	avgMs: number;
	maxMs: number;
	layoutWrites: number;
	transformFrames: number;
	highlights: number;
}

export const COST_WINDOW = 100;

export const EMPTY_METER: CostMeter = {
	moves: 0,
	longestFrameMs: 0,
	avgMs: 0,
	maxMs: 0,
	layoutWrites: 0,
	transformFrames: 0,
	highlights: 0,
};

/** One frame at 60Hz, the budget every move has to fit in. */
export const FRAME_MS = 1000 / 60;
