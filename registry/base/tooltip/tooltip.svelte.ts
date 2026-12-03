// Ported from mickadesign/fluid-functionalism registry/base/tooltip.tsx @ 6c7bfa59
// Svelte: the components are `tooltip*.svelte` and `group-bubble.svelte`; this file keeps the
// types, the contexts, the group store and the helpers they share.
import { getContext, setContext, type Snippet } from 'svelte';
import { motionValue, type MotionValue } from 'motion';

// ---------------------------------------------------------------------------
// Portal container context
// ---------------------------------------------------------------------------

const PORTAL_CONTAINER = Symbol('TooltipPortalContainer');

// Svelte: a getter, so a container bound after the provider mounts reaches the tooltips.
export function setTooltipPortalContainer(value: () => HTMLElement | null) {
	setContext(PORTAL_CONTAINER, value);
}

// Svelte: hands back the getter, read during init, so a caller derives the element from it
// without calling getContext again when the element arrives.
export function useTooltipPortalContainer(): () => HTMLElement | null {
	const get = getContext<(() => HTMLElement | null) | undefined>(PORTAL_CONTAINER);
	return () => get?.() ?? null;
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export const DEFAULT_DELAY = 200;

// Tracks whether an app-level <TooltipProvider> is above us. Each Tooltip
// only wraps itself in a local primitive Provider when there isn't one —
// a per-instance Provider would defeat cross-tooltip skip-delay grouping
// (moving between adjacent tooltips would re-wait the full delay).
const GROUP = Symbol('TooltipGroupContext');

export function setTooltipGroupContext(value: boolean) {
	setContext(GROUP, value);
}

export function useTooltipGroupContext(): boolean {
	return getContext<boolean | undefined>(GROUP) ?? false;
}

export interface TooltipProviderProps {
	children: Snippet;
	/** Hover delay before tooltips open, in ms. Defaults to 200. */
	delayDuration?: number;
	/** After a tooltip closes, adjacent tooltips opened within this window
	 *  skip the hover delay, in ms. Defaults to 300. */
	skipDelayDuration?: number;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type TooltipSide = 'top' | 'right' | 'bottom' | 'left';

export interface TooltipProps {
	/** Svelte: a string or a snippet, for upstream's ReactNode. */
	content: string | Snippet;
	/** A keystroke shown after the label as a key cap, e.g. "Esc". The bubble
	 *  keeps the height of a tooltip without one. A combo ("⇧⌘O") draws one
	 *  cap per key; a key with a space in its name goes in an array
	 *  (["Page Up"]). Empty means no cap. */
	shortcut?: string | readonly string[];
	/** Svelte: the trigger, drawn by a snippet that spreads the props it receives onto its
	 *  element, for upstream's single child element. */
	children: Snippet<[props: Record<string, unknown>]>;
	side?: TooltipSide;
	sideOffset?: number;
	/** Hover delay before this tooltip opens, in ms. Defaults to 200, or to the
	 *  ambient TooltipProvider's delayDuration when one is present. */
	delayDuration?: number;
	class?: string;
	/** Extra classes for the portalled positioner element — pass a z utility
	 *  here to lift the whole tooltip above other fixed layers (default: the --z-tooltip step, 70). */
	contentClassName?: string;
	/** When true, forces the tooltip open. When false, forces it closed. When undefined, uses default hover/focus behavior. */
	forceOpen?: boolean;
	/** Follow the cursor along one axis while hovering the trigger — for tall
	 *  or wide triggers (the Sidebar rail) where a centered tooltip sits far
	 *  from the pointer. The other axis stays anchored by `side`. */
	followCursor?: 'x' | 'y';
	/** Called when the tooltip's internal open state changes (before forceOpen is applied). */
	onOpenChange?: (open: boolean) => void;
	/** Whether the pointer can move onto the bubble and keep it open
	 *  (default). Pass false where the bubble covers something else to reach,
	 *  as over the next row of a list: the pointer then passes through it and
	 *  the tooltip closes with its trigger. */
	hoverable?: boolean;
}

// ---------------------------------------------------------------------------
// Animation helpers
// ---------------------------------------------------------------------------

export function getSlideOffset(side: TooltipSide) {
	switch (side) {
		case 'top':
			return { y: 4 };
		case 'bottom':
			return { y: -4 };
		case 'left':
			return { x: 4 };
		case 'right':
			return { x: -4 };
	}
}

// The bubble's label: inverted text at caption size. Trim recenters it; the
// padding bump only applies where text-box is supported, keeping the same
// overall height (~24px) as untrimmed browsers.
export const bubbleText =
	'text-background text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)] px-2 py-1 [text-box:trim-both_cap_alphabetic] supports-[text-box:trim-both]:py-2';

// ---------------------------------------------------------------------------
// TooltipGroup
// ---------------------------------------------------------------------------

// How long a grouped tooltip stays up after it closes, so the pointer can
// cross the gap to a neighbor without the bubble blinking out.
export const GROUP_HOLD_MS = 150;

/** The bubble a group is showing: what the next one takes over from. */
export interface GroupEntry {
	shape: HTMLElement;
	content: () => Snippet;
	isOpen: () => boolean;
	release: () => void;
	leave: () => void;
}

export interface GroupStore {
	get: () => GroupEntry | null;
	set: (entry: GroupEntry | null) => void;
	/** The side the group's bubbles sit on, once one has been placed. */
	side: () => TooltipSide | null;
	setSide: (side: TooltipSide | null) => void;
}

export function createGroupStore(): GroupStore {
	let shown: GroupEntry | null = null;
	// Svelte: state, so each tooltip reads the group's side again when it changes, as a React
	// render reads it again.
	let side = $state<TooltipSide | null>(null);
	return {
		get: () => shown,
		set: (entry) => {
			shown = entry;
		},
		side: () => side,
		setSide: (next) => {
			side = next;
		},
	};
}

// Where the primitive put a bubble, which is not always the side it was
// asked for: one that doesn't fit flips to the opposite side.
export const placedSide = (el: HTMLElement) =>
	(el.closest<HTMLElement>('[data-side]')?.dataset.side as TooltipSide | undefined) ?? null;

const GROUP_STORE = Symbol('TooltipGroupStoreContext');

export function setTooltipGroupStore(store: GroupStore) {
	setContext(GROUP_STORE, store);
}

export function useTooltipGroupStore(): GroupStore | null {
	return getContext<GroupStore | undefined>(GROUP_STORE) ?? null;
}

export interface TooltipGroupProps {
	children: Snippet;
	/** Hover delay before the first tooltip opens, in ms. Defaults to 200. */
	delayDuration?: number;
	/** After a tooltip closes, the others in the group opened within this
	 *  window skip the hover delay, in ms. Defaults to 300. */
	skipDelayDuration?: number;
}

export function createBubbleValues() {
	return {
		opacity: motionValue(0),
		slide: motionValue(0),
		left: motionValue(0),
		right: motionValue(0),
		top: motionValue(0),
		bottom: motionValue(0),
		rideX: motionValue(0),
		rideY: motionValue(0),
		label: motionValue(1),
		previous: motionValue(0),
	};
}

export type BubbleValues = ReturnType<typeof createBubbleValues>;
export type { MotionValue };

export type BubbleTransition = { type?: 'spring'; duration: number; bounce?: number };

// Radix renders tooltip content a second time for screen readers and skips
// the bubble's motion in that copy. Base UI has one copy: the one on screen.
export const inDescriptionCopy = (el: HTMLElement) => !el.isConnected;
