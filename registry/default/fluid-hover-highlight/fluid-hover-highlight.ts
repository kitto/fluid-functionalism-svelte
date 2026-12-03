// Ported from mickadesign/fluid-functionalism registry/default/fluid-hover-highlight.tsx @ 6c7bfa59
// Svelte: the component is `fluid-hover-highlight.svelte`; this file keeps the types and the
// pure helpers the unit test imports. `onFrame` is accepted but not called yet (see DIVERGENCES.md).
import type { Snippet } from 'svelte';
import type { Transition } from 'motion';
import { spring } from '#lib/springs.js';
import type { ItemRect, UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';

// ---------------------------------------------------------------------------
// The one hover highlight every fluid hover list renders: an absolutely
// positioned fill that springs between the rects `useFluidHover` measures.
// Consumers used to hand-roll this motion.div; this is that block, once.
//
//   const hover = useFluidHover(ref);
//   <FluidHoverHighlight {hover} class={shape.bg} />
//
// It owns no layout opinion beyond `absolute`: radius, z-index, and the
// offsetParent (the container must be `relative`) are the consumer's.
// ---------------------------------------------------------------------------

/** What the highlight reads off the hook: the highlighted index, the
 *  measured rects, whether they are current, and the pointer session. */
export type FluidHoverSource = Pick<
	UseFluidHoverReturn,
	'activeIndex' | 'itemRects' | 'isMeasured' | 'session'
>;

interface HighlightFromHook {
	/** The hook's return value. The highlight sits on
	 *  `itemRects[activeIndex]` once `isMeasured`, and re-keys on the session. */
	hover: FluidHoverSource;
	/** Keep the list's state but show nothing (a closed popup, hover switched
	 *  off). Runs the exit fade. */
	hidden?: boolean;
	rect?: never;
	session?: never;
}

interface HighlightFromRect {
	/** For lists that resolve their own rect (the sidebar's unified scope):
	 *  the rect to sit on, in the container's coordinate space. `null` hides
	 *  the highlight (it fades out on `spring.fast.exit`). */
	rect: ItemRect | null;
	/** `session` from `useFluidHover`. It steps when the cursor enters the
	 *  container, which re-keys the highlight so it fades in at `from ?? rect`
	 *  instead of sliding over from wherever it was last. */
	session: number;
	hover?: never;
	hidden?: never;
}

export type FluidHoverHighlightProps = (HighlightFromHook | HighlightFromRect) & {
	/** Where a fresh session fades in from. Defaults to the rect itself, and
	 *  that is right for a list with a selected item: the highlight appears on
	 *  the item under the pointer, it does not slide out of the selected one.
	 *  For a fill the hover extends (the calendar's range start). */
	from?: ItemRect | null;
	/** `false` starts a fresh session opaque instead of fading in: for a
	 *  `from` under a filled item (the calendar's range start), so the
	 *  highlight reads as sliding out of it. */
	fadeIn?: boolean;
	/** Radius, z-index, anything else. Merged onto
	 *  `absolute bg-hover pointer-events-none`. */
	class?: string;
	/** The positional spring. Defaults to `spring.fast`. Pass `false` to snap
	 *  to the new rect with no travel (a layout reflow that moved the rows
	 *  underneath, not a hover change). The opacity fade is always 0.08s. */
	transition?: Transition | false;
	/** Every frame the highlight moves or fades: where it is now (container
	 *  coordinates) and how opaque. For things that should follow the fill
	 *  itself rather than its target, like dividers that hide only once it
	 *  covers them. */
	onFrame?: (box: { y: number; height: number; opacity: number }) => void;
	/** Rides the fill: positioned against it, moved and faded with it. For a
	 *  mark that belongs to the lit item and should glide there with the
	 *  fill instead of blinking from item to item (DataTable's row box). */
	children?: Snippet;
};

const fade: Transition = { duration: 0.08 };
const snap: Transition = { duration: 0 };

/** A measured rect as animation targets: position as a transform, size as
 *  layout. Exported for the unit test. */
export function toTarget(rect: ItemRect) {
	return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
}

/**
 * Resolves the positional transition. Reduced motion keeps the opacity fade
 * and drops the travel, per the motion guidelines: fewer and gentler, not
 * none. Exported for the unit test.
 */
export function resolveHighlightTransition(
	transition: Transition | false | undefined,
	reduceMotion: boolean,
): Transition {
	const positional = transition === false || reduceMotion ? snap : (transition ?? spring.fast);
	return { ...positional, opacity: fade };
}

/** The rect and session a set of props resolves to. Exported for the test. */
export function resolveHighlightSource(props: FluidHoverHighlightProps): {
	rect: ItemRect | null;
	session: number;
} {
	if (props.hover) {
		const { activeIndex, itemRects, isMeasured, session } = props.hover;
		const rect =
			!props.hidden && isMeasured && activeIndex !== null ? (itemRects[activeIndex] ?? null) : null;
		return { rect, session };
	}
	return { rect: props.rect, session: props.session };
}
