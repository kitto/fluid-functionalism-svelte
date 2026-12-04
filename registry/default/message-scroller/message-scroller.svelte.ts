// Ported from mickadesign/fluid-functionalism registry/default/message-scroller.tsx @ 6c7bfa59 (context, types)
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';

/** How close to the end (px) still counts as "at the end". */
export const END_THRESHOLD = 24;

/** Keys that scroll a focused region: the ones that interrupt a glide. */
export const SCROLL_KEYS = new Set([
	'ArrowUp',
	'ArrowDown',
	'PageUp',
	'PageDown',
	'Home',
	'End',
	' ',
]);

export const maxTop = (el: HTMLElement) => el.scrollHeight - el.clientHeight;

export interface MessageScrollerContextValue {
	/** Whether the transcript is scrolled to its end. */
	readonly atEnd: boolean;
	/** Glide to the end and follow new output again. */
	scrollToEnd: () => void;
	/** A turn-start row mounted (`present`) or left. */
	registerAnchor: (el: HTMLElement, present: boolean) => void;
	contentRef: (el: HTMLDivElement | null) => void;
}

const MessageScrollerContext = Symbol('MessageScrollerContext');

export function setMessageScrollerContext(value: MessageScrollerContextValue) {
	setContext(MessageScrollerContext, value);
}

export function useScrollerContext(part: string): MessageScrollerContextValue {
	const ctx = getContext<MessageScrollerContextValue | undefined>(MessageScrollerContext);
	if (!ctx) throw new Error(`${part} must be used inside <MessageScroller>`);
	return ctx;
}

/** Read the scroller from anywhere inside it: `atEnd` and `scrollToEnd()`.
 *  Svelte: `atEnd` is a getter, so it stays live. */
export function useMessageScroller(): { readonly atEnd: boolean; scrollToEnd: () => void } {
	const ctx = useScrollerContext('useMessageScroller');
	return {
		get atEnd() {
			return ctx.atEnd;
		},
		scrollToEnd: ctx.scrollToEnd,
	};
}

// ─── MessageScroller ──────────────────────────────────────────────────────
// The scroll position of a chat transcript, and nothing else: it holds no
// messages and no chat state.
//
//  - Follow: while the reader is at the end, the view stays there as a reply
//    streams in. Scrolling away by hand lets go; the button (or sending a
//    message) picks it back up.
//  - Anchor: a row marked `anchor` (a user turn) glides to the top of the view
//    when it arrives, and the reply grows under it without moving it. A spacer
//    under the content makes that position reachable while the reply is still
//    short; it shrinks as the reply grows, and once it reaches 0 plain
//    following takes over.
export interface MessageScrollerProps extends HTMLAttributes<HTMLDivElement> {
	/** Keep the end in view while content grows and the reader is at the end.
	 *  Defaults to true. */
	autoScroll?: boolean;
	/** Pixels of the previous message left visible above an anchored row. */
	peek?: number;
	/** Classes for the scrolling element (padding, `scroll-fade`). */
	viewportClassName?: string;
	/** Accessible name of the scrolling region. */
	label?: string;
	children: Snippet;
	ref?: HTMLDivElement | null;
}

export interface MessageScrollerContentProps extends HTMLAttributes<HTMLDivElement> {
	children: Snippet;
	ref?: HTMLDivElement | null;
}

export interface MessageScrollerItemProps extends HTMLAttributes<HTMLDivElement> {
	/** Marks the start of a turn (a user message). When the row arrives it
	 *  glides to the top of the view and the reply grows under it. */
	anchor?: boolean;
	children: Snippet;
	ref?: HTMLDivElement | null;
}

export interface MessageScrollerButtonProps extends Omit<HTMLButtonAttributes, 'children'> {
	/** Accessible name. */
	label?: string;
}
