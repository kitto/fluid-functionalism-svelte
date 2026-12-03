// Ported from mickadesign/fluid-functionalism registry/default/carousel-dots.tsx @ 6c7bfa59
// Svelte: the components are `carousel-dots.svelte` and `carousel-dot.svelte`; this file keeps
// the constants, the fill math and the props types.
import type { HTMLAttributes } from 'svelte/elements';
import type { MotionValue } from 'motion';

// ─── CarouselDots ───────────────────────────────────────────────────────
// A row of 6px dots, one per slide. The current one stretches into a 24px
// pill. Static, it is solid; with `autoplay` it fills over each slide's
// duration and then moves to the next. Each dot sits in an
// 18px round click area, and one fluid highlight glides between those areas
// on hover, so the target you are about to hit is always visible.

/** Dot height, and the diameter of every resting dot. */
export const DOT_PX = 6;
/** Width of the current dot's pill. */
export const PILL_PX = 24;

/** The light track every dot shares; the playing pill's fill is darker. */
export const TRACK_COLOR = 'color-mix(in oklab, var(--foreground), transparent 85%)';
export const FILL_COLOR = 'color-mix(in oklab, var(--foreground), transparent 60%)';

/** The fill is a full-width pill slid in from the left, never scaled:
 *  scaling would squash its rounded end. At 0 a full dot shows, so the
 *  clock starts as a perfect circle; at 1 it covers the pill. */
export const fillAt = (p: number) => {
	const clamped = Math.min(Math.max(p, 0), 1);
	return `translateX(calc(${clamped - 1} * (100% - ${DOT_PX}px)))`;
};

export interface CarouselDotsAutoplay {
	/** How long each slide plays before the next one, in ms. Default 3000. */
	duration?: number;
	/** Holds the fill where it is, e.g. while the pointer is over the slide. */
	paused?: boolean;
	/** After the last slide, go back to the first. Default true. */
	loop?: boolean;
}

export interface CarouselDotsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange'> {
	/** How many dots to show. */
	count: number;
	/** Index of the current dot. */
	value: number;
	/** Called with the index of a clicked dot, and with the next index each
	 *  time autoplay finishes a slide. */
	onValueChange?: (index: number) => void;
	/** Autoplay: the current pill fills over `duration`, then the next slide
	 *  comes in. `true` uses the defaults. Omit it for a static, solid pill. */
	autoplay?: boolean | CarouselDotsAutoplay;
	/** Drive the fill yourself, from 0 to 1, when something else owns the
	 *  clock. A MotionValue moves it every frame without re-rendering.
	 *  Takes precedence over `autoplay`. */
	progress?: number | MotionValue<number>;
	/** Accessible name for each dot. Defaults to "Go to slide N". */
	getLabel?: (index: number) => string;
	ref?: HTMLDivElement | null;
}

export const defaultLabel = (index: number) => `Go to slide ${index + 1}`;
export const DEFAULT_DURATION = 3000;
/** A frame longer than this is a stall (a background tab), not playback. */
export const MAX_FRAME_MS = 100;
