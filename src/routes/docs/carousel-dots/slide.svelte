<!-- Ported from mickadesign/fluid-functionalism app/docs/carousel-dots/page.tsx @ d26eb157 (Slide) -->
<script lang="ts">
	import { useShape } from '#lib/shape-context/index.js';
	import { cn } from '#lib/utils.js';
	import {
		motion,
		motionStyle,
		presence,
		presenceGroup,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { slideVariants } from '#lib/docs/slide-direction.svelte.js';

	/** The slide both demos page through: a label that slides sideways. */
	let { index, direction, slides }: { index: number; direction: number; slides: string[] } =
		$props();

	const shape = useShape();
	// Svelte: AnimatePresence's `initial={false}` for the first label. The labels share one grid
	// cell, so a leaving one takes no space of its own, as popLayout arranges upstream.
	const group = presenceGroup();
	const slideMotion = (): MotionProps => ({
		initial: group.initial(slideVariants.enter(direction)),
		animate: slideVariants.center,
	});
</script>

<div
	class={cn(
		'relative grid size-40 place-items-center overflow-hidden border border-border/60 bg-background',
		shape.container,
	)}
	{@attach group.attach}
>
	{#key index}
		<span
			class="col-start-1 row-start-1 text-site-body text-foreground"
			style={motionStyle(slideMotion)}
			{@attach motion(slideMotion)}
			out:presence={{ exit: slideVariants.exit(direction) }}
		>
			{slides[index]}
		</span>
	{/key}
</div>
