// Ported from mickadesign/fluid-functionalism registry/standard/fluid-hover-highlight.tsx @ 033f95e7
// Svelte: the component is `fluid-hover-highlight.svelte`; this file keeps the types and the
// helper, at the same paths as fluid hover's highlight so either installs over the other.
import type { Snippet } from 'svelte';
import type { ItemRect, UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';

// ---------------------------------------------------------------------------
// Standard hover's highlight: a plain fill on the lit item. It appears and
// leaves with the pointer, with no travel between items and no fade. Same
// props as fluid hover's highlight, so components render it unchanged; the
// motion-only props (`from`, `fadeIn`, `transition`) are accepted and unused.
//
//   const hover = useFluidHover(ref);
//   <FluidHoverHighlight {hover} class={shape.bg} />
// ---------------------------------------------------------------------------

/** What the highlight reads off the hook. */
export type FluidHoverSource = Pick<
	UseFluidHoverReturn,
	'activeIndex' | 'itemRects' | 'isMeasured' | 'session'
>;

interface HighlightFromHook {
	/** The hook's return value. The highlight sits on
	 *  `itemRects[activeIndex]` once `isMeasured`. */
	hover: FluidHoverSource;
	/** Keep the list's state but show nothing (a closed popup). */
	hidden?: boolean;
	rect?: never;
	session?: never;
}

interface HighlightFromRect {
	/** For lists that resolve their own rect: the rect to sit on, in the
	 *  container's coordinate space. `null` hides the highlight. */
	rect: ItemRect | null;
	session: number;
	hover?: never;
	hidden?: never;
}

export type FluidHoverHighlightProps = (HighlightFromHook | HighlightFromRect) & {
	/** Unused by standard hover (nothing travels). */
	from?: ItemRect | null;
	/** Unused by standard hover (nothing fades). */
	fadeIn?: boolean;
	/** Radius, z-index, anything else. Merged onto
	 *  `absolute bg-hover pointer-events-none`. */
	class?: string;
	/** Unused by standard hover (nothing travels). */
	transition?: unknown;
	/** Where the fill is, each time it moves or goes (opacity 0): for what
	 *  must sit with it from outside (a table's fill over frozen columns).
	 *  Fluid hover reports every frame of its glide; here, each change. */
	onFrame?: (box: { y: number; height: number; opacity: number }) => void;
	/** Sits on the fill, positioned against it. */
	children?: Snippet;
};

/** The rect a set of props resolves to. Svelte: split out of the component, as fluid hover's
 *  `resolveHighlightSource` is. */
export function resolveHighlightRect(props: FluidHoverHighlightProps): ItemRect | null {
	if (props.hover) {
		const { activeIndex, itemRects, isMeasured } = props.hover;
		return !props.hidden && isMeasured && activeIndex !== null
			? (itemRects[activeIndex] ?? null)
			: null;
	}
	return props.rect;
}
