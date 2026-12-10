<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ d26eb157 (CaptionText) -->
<script lang="ts">
	/** The month name. The one sliding out stays visible for the crossfade but
	 *  leaves the live region, so a month change is announced once. */
	import { fontWeights } from '#lib/font-weight.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { typeClass } from '#lib/size-context/index.js';
	import { cn } from '#lib/utils.js';
	import { useDayPicker } from '#lib/day-picker/index.js';
	import { shownElsewhere, slideVariants, useCalendarContext, useGridContext } from './calendar.js';
	import type { MotionTarget } from '#lib/motion/index.js';

	let {
		compact,
		monthTime,
		offset,
		stride,
		centered,
		present,
		text,
		initial,
		onExitComplete,
	}: {
		compact: boolean;
		monthTime: number;
		offset: number;
		stride: number | null;
		centered: boolean;
		/** Svelte: AnimatePresence's useIsPresent, from the presence list. */
		present: boolean;
		/** The caption. A leaving caption keeps the last one it showed. */
		text: string;
		/** The entrance, or false where AnimatePresence initial={false} skips it. */
		initial: (target: MotionTarget) => MotionTarget | false;
		onExitComplete: () => void;
	} = $props();
	const cal = useCalendarContext();
	const grid = useGridContext();
	const dayPicker = useDayPicker();
	let last = '';
	const shown = $derived.by(() => {
		if (present) last = text;
		return last;
	});
	const hidden = $derived(shownElsewhere(dayPicker.months, monthTime, present, stride));
	const variants = $derived(
		slideVariants(offset, stride, grid.stacked ? 'y' : 'x', cal.numberOfMonths === 1),
	);
	const captionMotion = (): MotionProps =>
		present
			? { initial: initial(variants.enter(grid.direction)), animate: variants.center }
			: { animate: variants.exit(grid.direction), onAnimationComplete: onExitComplete };
</script>

<span
	role={present ? 'status' : undefined}
	aria-live={present ? 'polite' : undefined}
	aria-hidden={present ? undefined : true}
	class={cn(
		'col-start-1 row-start-1 whitespace-nowrap text-foreground [text-box:trim-both_cap_alphabetic]',
		// Centered side by side, where captions are; left everywhere else
		// (one month too), so a shorter title doesn't sit centered in the
		// cell while the longer one leaves, then jump left when it shrinks.
		centered ? 'justify-self-center' : 'justify-self-start',
		hidden && 'invisible',
		typeClass('body', compact ? 'compact' : 'default'),
	)}
	style:font-variation-settings={fontWeights.semibold}
	style={motionStyle(captionMotion)}
	{@attach motion(captionMotion)}
>
	{shown}
</span>
