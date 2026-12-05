<!-- Ported from mickadesign/fluid-functionalism registry/base/slider.tsx @ 033f95e7 (TooltipValue, internal) -->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { styleEffect, transformValue, type MotionValue } from 'motion';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { spring } from '#lib/springs.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { THUMB_SIZE } from './slider.js';

	interface TooltipValueProps {
		value: number;
		formatValue: (v: number) => string;
		motionX: MotionValue<number>;
	}

	// The thumb-riding bubble for valuePosition="tooltip". Its x is a transform
	// of the thumb's motion value (left offset + THUMB_SIZE / 2 = thumb center),
	// so it follows springs and drags frame by frame.
	let { value, formatValue, motionX }: TooltipValueProps = $props();

	const shape = useShape();
	// Svelte: the motion value is fixed for the bubble's life, as useTransform's source is.
	const tooltipX = transformValue(() => motionX.get() + THUMB_SIZE / 2);
	// Svelte: written as `left`, not the transform's x: the entrance and exit animate y on the
	// same element, and two writers of `transform` would overwrite each other. The bubble has
	// no `left` of its own, so its static position is 0 and the two place it alike.
	const followX: Attachment<HTMLElement> = (node) => {
		node.style.left = `${tooltipX.get()}px`;
		return styleEffect(node, { left: tooltipX });
	};
</script>

<div
	class="absolute -translate-x-1/2 pointer-events-none z-20"
	style:top="-16px"
	{@attach followX}
	{@attach motion(() => ({
		initial: { opacity: 0, y: 4 },
		animate: { opacity: 1, y: 0 },
		transition: spring.fast,
	}))}
	out:presence={{ exit: { opacity: 0, y: 4, transition: spring.fast.exit } }}
>
	<span
		class={cn(
			'text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)] text-background tabular-nums whitespace-nowrap bg-foreground px-2 py-1',
			shape.bg,
		)}
		style:font-variation-settings={fontWeights.normal}
	>
		{formatValue(value)}
	</span>
</div>
