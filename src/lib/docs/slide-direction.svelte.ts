// Ported from mickadesign/fluid-functionalism lib/docs/slide-direction.ts @ 033f95e7
import { spring } from '#lib/springs.js';

// Shared by the CarouselDots demos (doc page and home tile): slide state
// plus the direction of the last change, and the sideways label motion.

/** How far a slide's label travels sideways on a change, in px. */
const SLIDE_SHIFT = 24;

/** Direction-aware: forward (+1) comes in from the right and leaves to the
 *  left, back (-1) the other way. Pass the direction as `custom` on both the
 *  AnimatePresence and the label, so the leaving one moves the same way. */
// Svelte: the label reads the direction when it enters and when its exit starts.
export const slideVariants = {
	enter: (dir: number) => ({ opacity: 0, x: dir * SLIDE_SHIFT }),
	center: { opacity: 1, x: 0, transition: spring.moderate },
	exit: (dir: number) => ({ opacity: 0, x: -dir * SLIDE_SHIFT, transition: spring.moderate.exit }),
};

/** A dot picked by hand compares indices, so clicking back from the last
 *  dot to the first goes left; anything else (autoplay wrapping around)
 *  keeps moving forward. Spread `markByHand` on a wrapper around the dots. */
export function useSlideDirection() {
	let slide = $state(0);
	let direction = $state(1);
	let byHand = false;
	const onValueChange = (next: number) => {
		const picked = byHand;
		byHand = false;
		direction = picked ? (next > slide ? 1 : -1) : 1;
		slide = next;
	};
	// Pointer or keyboard on the dots marks the next change as a pick.
	const markByHand = {
		onpointerdowncapture: () => {
			byHand = true;
		},
		onkeydowncapture: () => {
			byHand = true;
		},
	};
	return {
		get slide() {
			return slide;
		},
		get direction() {
			return direction;
		},
		onValueChange,
		markByHand,
	};
}
