// Ported from mickadesign/fluid-functionalism registry/default/code-block.tsx @ d26eb157
// Svelte: the components are `code-block.svelte` and `copy-button.svelte`; this file keeps the
// props type, the copy helper and the icon swap's targets.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { spring } from '#lib/springs.js';
import type { SizeVariant } from '#lib/size-context/index.js';

// ---------------------------------------------------------------------------
// CodeBlock shows code or command output: a header with the language (or a
// title) and a copy button, over a body that scrolls. It is made of the
// library's own parts: the ghost icon Button with its Tooltip, the ScrollArea
// scrollbar with scroll-fade edges, and the icon swap every copy control
// uses. It ships no highlighter. Pass highlighted markup as children (Shiki,
// a markdown renderer's code output) and `code` stays the plain string the
// button copies.
// ---------------------------------------------------------------------------

export interface CodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
	/** The plain code. Rendered as is when there are no children, and always
	 *  what the copy button copies. */
	code: string;
	/** Language label in the header (`tsx`, `bash`). */
	language?: string;
	/** Header text in place of the language: a file name, a command. */
	/** Svelte: a string or a snippet, for upstream's ReactNode. */
	title?: string | Snippet;
	/** Highlighted markup to render in place of the plain code. */
	children?: Snippet;
	/** Number the lines. Plain code only: highlighted children own their lines. */
	lineNumbers?: boolean;
	/** Wrap long lines instead of scrolling sideways. */
	wrap?: boolean;
	/** Cap the body's height in pixels; taller code scrolls. */
	maxHeight?: number;
	/** Hide the header. The copy button then floats over the top right corner. */
	hideHeader?: boolean;
	/** Called after a successful copy. */
	onCopy?: () => void;
	/** Step on the size ladder. Wins over the surrounding SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}

/** Copy with the async Clipboard API, falling back to a temporary textarea
 *  when it is unavailable or denied (insecure context, permissions policy). */
export async function copyText(text: string) {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		const textarea = document.createElement('textarea');
		textarea.value = text;
		textarea.setAttribute('readonly', '');
		textarea.style.position = 'fixed';
		textarea.style.opacity = '0';
		// 16px: iOS Safari zooms the page into a focused field set smaller.
		textarea.style.fontSize = '16px';
		document.body.appendChild(textarea);
		textarea.select();
		textarea.setSelectionRange(0, textarea.value.length);
		let ok = false;
		try {
			ok = document.execCommand('copy');
		} catch {
			ok = false;
		}
		document.body.removeChild(textarea);
		return ok;
	}
}

// The icon swap: two glyphs in one cell, crossfading with a touch of blur and
// scale, so the slot never resizes. Both are tweens: the arriving glyph rides
// the fast tier's full duration and the leaving one its exit, so an appear
// always outlasts a disappear.
export const SHOWN = { opacity: 1, scale: 1, filter: 'blur(0px)' };
export const HIDDEN = { opacity: 0, scale: 0.6, filter: 'blur(4px)' };
export const ENTER = {
	type: 'tween' as const,
	duration: spring.fast.duration,
	ease: 'easeOut' as const,
};
export const LEAVE = {
	type: 'tween' as const,
	...spring.fast.exit,
	ease: 'easeIn' as const,
};
