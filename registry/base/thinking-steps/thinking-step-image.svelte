<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 033f95e7 (ThinkingStepImage) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import type { ThinkingStepImageProps } from './thinking-steps.js';

	let { src, alt = '', caption, delay = 0, class: className }: ThinkingStepImageProps = $props();

	const shape = useShape();
	// The caption role of the type scale — see /docs/sizes.
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const imageMotion = (): MotionProps => ({
		initial: { opacity: 0, filter: 'blur(4px)' },
		animate: { opacity: 1, filter: 'blur(0px)' },
		transition: {
			opacity: { duration: 0.2, delay, ease: 'easeOut' },
			filter: { duration: 0.15, delay },
		},
	});
</script>

<div class={cn('mt-1.5', className)} style={motionStyle(imageMotion)} {@attach motion(imageMotion)}>
	<!-- Screenshots often end in white; an inset neutral hairline keeps the
	     edge visible without changing the measured image or panel height. -->
	<img
		{src}
		{alt}
		class={cn(
			'w-full max-w-[200px] object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10',
			shape.container,
		)}
	/>
	{#if caption}
		<span
			class={cn(
				typeClass('caption', compact ? 'compact' : 'default'),
				'text-muted-foreground mt-1 block',
			)}
		>
			{caption}
		</span>
	{/if}
</div>
