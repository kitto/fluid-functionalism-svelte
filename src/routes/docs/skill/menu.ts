// Ported from mickadesign/fluid-functionalism app/docs/skill/menu-example.tsx @ 033f95e7 (ROWS, ROW_H, LIST_PAD, rowTop, TURN, HOLD_MS, rowBase)

export const ROWS = [
	{ label: 'Inbox', count: 12 },
	{ label: 'Drafts', count: 3 },
	{ label: 'Sent', count: 48 },
	{ label: 'Archive', count: 210 },
	{ label: 'Trash', count: 7 },
];

/* Rows are h-9 (36px) stacked with no gap inside p-2 (8px), the same on
   both sides so the only difference is behavior. */
const ROW_H = 36;
const LIST_PAD = 8;
export const rowTop = (i: number) => LIST_PAD + i * ROW_H;

/** One turn: glide to a row, sometimes click it. The generic side plays it,
 *  then the skill side plays the same turn. */
export const TURN: Array<{ row: number; click?: boolean }> = [
	{ row: 3, click: true },
	{ row: 0, click: true },
	{ row: 4 },
	{ row: 1, click: true },
];
export const HOLD_MS = 600;

export const rowBase =
	'relative z-10 flex h-9 w-full shrink-0 items-center gap-2 px-3 text-left text-site-body text-foreground outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]';
