<!-- Ported from mickadesign/fluid-functionalism registry/default/carousel-dots.tsx @ 033f95e7 (CarouselDots) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { isMotionValue, motionValue, transformValue, type MotionValue } from 'motion';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import CarouselDot from './carousel-dot.svelte';
	import {
		DEFAULT_DURATION,
		MAX_FRAME_MS,
		defaultLabel,
		fillAt,
		type CarouselDotsProps,
	} from './carousel-dots.js';

	let {
		count,
		value,
		onValueChange,
		autoplay,
		progress,
		getLabel = defaultLabel,
		class: className,
		ref = $bindable(null),
		...props
	}: CarouselDotsProps = $props();

	const hover = useFluidHover(
		() => ref,
		() => ({ axis: 'x' }),
	);
	const reduced = $derived.by(useReducedMotion());

	const options = $derived(autoplay === true ? {} : autoplay || null);
	const autoplaying = $derived(options !== null && progress === undefined);
	const duration = $derived(options?.duration ?? DEFAULT_DURATION);
	const paused = $derived(options?.paused ?? false);
	const loop = $derived(options?.loop ?? true);

	// One local motion value serves every mode: a static pill sits at 1, a
	// number is copied in, and autoplay advances it on its own clock.
	const local = motionValue(
		untrack(() => (typeof progress === 'number' ? progress : autoplaying ? 0 : 1)),
	);
	$effect(() => {
		if (typeof progress === 'number') local.set(progress);
		else if (progress === undefined && !autoplaying) local.set(1);
	});

	// Autoplay restarts the fill whenever the slide changes, whoever changed
	// it: a click, the clock itself, or the parent. `waiting` is set once
	// the clock has asked for the next slide, so it asks once, not every
	// frame, if the parent is slow to (or chooses not to) move on.
	let waiting = false;
	$effect(() => {
		void value;
		waiting = false;
		if (autoplaying) local.set(0);
	});

	// Svelte: the clock reads the props as they are on each frame, untracked, for upstream's
	// latest values behind a ref, so it never restarts when they change.
	$effect(() => {
		// Reduced motion: no timer moves the page on the reader's behalf.
		if (!autoplaying || reduced) return;
		let raf = 0;
		let last = performance.now();
		const tick = (now: number) => {
			const dt = now - last;
			last = now;
			untrack(() => {
				if (!paused && !waiting && dt < MAX_FRAME_MS) {
					const next = local.get() + dt / duration;
					if (next < 1) {
						local.set(next);
					} else if (loop || value < count - 1) {
						local.set(1);
						waiting = true;
						onValueChange?.((value + 1) % count);
					} else {
						local.set(1);
					}
				}
			});
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	const source: MotionValue<number> = $derived(isMotionValue(progress) ? progress : local);
	const fillTransform = $derived.by(() => {
		const from = source;
		return transformValue(() => fillAt(from.get()));
	});
	// Svelte: a replaced transform stops following its source, as useTransform's does.
	$effect(() => {
		const transform = fillTransform;
		return () => transform.destroy();
	});

	// Sharp squares the dots, the pill and the highlight; otherwise round.
	const shape = useShape();
	const round = $derived(shape.variant === 'sharp' ? 'rounded-none' : 'rounded-full');
</script>

<div
	bind:this={ref}
	role="group"
	aria-label="Slides"
	class={cn('relative flex w-fit items-center', className)}
	{...hover.handlers}
	{...props}
>
	<FluidHoverHighlight {hover} class={round} />
	{#each { length: count }, i (i)}
		<CarouselDot
			index={i}
			label={getLabel(i)}
			current={i === value}
			{fillTransform}
			{reduced}
			registerItem={hover.registerItem}
			{round}
			onSelect={onValueChange}
		/>
	{/each}
</div>
