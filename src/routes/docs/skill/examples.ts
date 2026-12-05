// Ported from mickadesign/fluid-functionalism app/docs/skill/examples.tsx @ 6c7bfa59 (TABS, COMMAND, actionClass, clickWithoutClipboard, button, SIZES)
// Svelte: the shared constants and the clipboard stand-in; each example is its own component
// beside this file. COMMAND installs this port's skill, not upstream's.

import { SKILL_REPO } from '#lib/docs/install-brief.js';

// ---------------------------------------------------------------------------
// The other /docs/skill examples. Each pairs what an agent writes on its own with
// what it writes following the skill's references: the real Tabs component,
// InputCopy component, and the Button's 1px press.
// The script plays the generic side, then the skill side, turn by turn, with
// a cursor that glides to each target and clicks it; a real pointer takes
// over while inside.
// ---------------------------------------------------------------------------

export const TABS = ['Overview', 'Activity', 'Settings'];

export const COMMAND = `npx skills add ${SKILL_REPO}`;

export const actionClass =
	'flex h-7 shrink-0 items-center gap-1.5 px-1.5 text-site-caption text-muted-foreground [&:is(:hover,[data-script-hover])]:text-foreground';

/** Clicks the real InputCopy so it plays its own feedback, without touching
 *  the visitor's clipboard. A stand-in `writeText` swallows the one write of
 *  `value` this click makes, whenever InputCopy gets to it, and passes any
 *  other write through; it steps aside after that write, or after 1s. With
 *  no async Clipboard API, InputCopy would fall back to execCommand, which
 *  nothing can intercept, so the click is skipped. */
export function clickWithoutClipboard(button: HTMLElement | null, value: string) {
	const clipboard = navigator.clipboard;
	if (!button || !clipboard) return;
	const own = Object.prototype.hasOwnProperty.call(clipboard, 'writeText');
	const writeText = clipboard.writeText;
	let restored = false;
	const restore = () => {
		if (restored) return;
		restored = true;
		if (own) clipboard.writeText = writeText;
		else Reflect.deleteProperty(clipboard, 'writeText');
	};
	clipboard.writeText = (text: string) => {
		if (text !== value) return writeText.call(clipboard, text);
		restore();
		return Promise.resolve();
	};
	window.setTimeout(restore, 1000);
	button.click();
}

export const button =
	'relative inline-flex items-center justify-center text-background outline-none';

/** The same press on 2 sizes: the compact rung of the ladder above a wide
 *  default button. The script presses them one after the other, so the
 *  difference between them is felt, not just seen. */
export const SIZES = [
	{ className: 'h-7 px-3 text-site-caption', label: 'Skip' },
	{ className: 'h-9 w-full max-w-64 text-site-body', label: 'Continue' },
];
