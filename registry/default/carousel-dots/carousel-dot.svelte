<!-- Ported from mickadesign/fluid-functionalism registry/default/carousel-dots.tsx @ 033f95e7 (Dot) -->
<script lang="ts">
	import { styleEffect, type MotionValue } from 'motion';
	import type { Attachment } from 'svelte/attachments';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { DOT_PX, FILL_COLOR, PILL_PX, TRACK_COLOR } from './carousel-dots.js';

	let {
		index,
		label,
		current,
		fillTransform,
		reduced,
		registerItem,
		onSelect,
		round,
	}: {
		index: number;
		label: string;
		current: boolean;
		fillTransform: MotionValue<string>;
		reduced: boolean;
		registerItem: (index: number, element: HTMLElement | null) => void;
		onSelect?: (index: number) => void;
		round: string;
	} = $props();

	let ref = $state<HTMLButtonElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);

	// Svelte: `style={{ transform: fillTransform }}` on a motion.span.
	const fill: Attachment<HTMLElement> = (node) => styleEffect(node, { transform: fillTransform });
	const dotMotion = (): MotionProps => ({
		initial: false,
		animate: { width: current ? PILL_PX : DOT_PX },
		transition: reduced ? { duration: 0 } : spring.moderate,
	});
</script>

<!-- Equal padding on every side: an 18px round click area per dot, and
     12px between dots. No gap, so the highlight never drops out. -->
<button
	bind:this={ref}
	type="button"
	onclick={() => onSelect?.(index)}
	aria-label={label}
	aria-current={current ? 'true' : undefined}
	class={cn(
		'relative z-10 flex items-center p-1.5 outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
		round,
	)}
>
	<!-- Width is a layout value, which MotionConfig's reduced motion does
	     not cover, so the dot gates it itself: instant under reduced motion. -->
	<span
		class={cn('relative block overflow-hidden', round)}
		style:height="{DOT_PX}px"
		style:background-color={TRACK_COLOR}
		style={motionStyle(dotMotion)}
		{@attach motion(dotMotion)}
	>
		{#if current}
			<span
				aria-hidden="true"
				class={cn('absolute inset-0', round)}
				style:background-color={FILL_COLOR}
				{@attach fill}
			></span>
		{/if}
	</span>
</button>
