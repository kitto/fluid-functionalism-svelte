<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (FilmSteps) -->
<script lang="ts">
	/** The film's steps under it, as one list in the system's manner: the step
	 *  playing sits on a surface that glides to the next one, a bar along its
	 *  bottom filling as the step plays, its title at the selected weight; the hover highlight glides
	 *  under the pointer, and a click jumps the film there. Its own component, so the per-frame
	 *  progress only re-renders the steps, not the hero around them. */
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { typeClass } from '#lib/type-scale.js';
	import { spring } from '#lib/springs.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { useSizeVariant } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FILM_LENGTH, HOVER_TRANSITION, SKILL_STEPS } from './sections.svelte.js';

	let { video }: { video: () => HTMLVideoElement | null } = $props();

	const sizeVariant = useSizeVariant();
	const shape = useShape();
	let list = $state<HTMLOListElement | null>(null);
	const hover = useFluidHover(
		() => list,
		() => ({ axis: 'xy' }),
	);
	const hovered = $derived(hover.activeIndex);
	let step = $state(0);
	let progress = $state(0);

	$effect(() => {
		const el = video();
		if (!el) return;
		let frame = 0;
		const tick = () => {
			const t = el.currentTime;
			const i = SKILL_STEPS.findLastIndex((s) => t >= s.at);
			const end = SKILL_STEPS[i + 1]?.at ?? FILM_LENGTH;
			step = i;
			progress = (t - SKILL_STEPS[i].at) / (end - SKILL_STEPS[i].at);
			frame = requestAnimationFrame(tick);
		};
		const start = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(tick);
		};
		const stop = () => cancelAnimationFrame(frame);
		el.addEventListener('play', start);
		el.addEventListener('pause', stop);
		return () => {
			stop();
			el.removeEventListener('play', start);
			el.removeEventListener('pause', stop);
		};
	});

	const seek = (i: number) => {
		const el = video();
		if (!el) return;
		el.currentTime = SKILL_STEPS[i].at;
		step = i;
		progress = 0;
		if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) el.play().catch(() => {});
	};

	const stepRect = $derived(hover.itemRects[step]);
	const hoverRect = $derived(
		hovered !== null && hovered !== step ? hover.itemRects[hovered] : null,
	);
	const borderRadius = $derived(shape.containerRadius);
	const register = (i: number) => (el: HTMLButtonElement) => {
		hover.registerItem(i, el);
		return () => hover.registerItem(i, null, el);
	};
</script>

<ol
	bind:this={list}
	class="relative grid grid-cols-1 gap-1 @xl:grid-cols-3"
	onmousemove={hover.handlers.onmousemove}
	onmouseenter={hover.handlers.onmouseenter}
	onmouseleave={hover.handlers.onmouseleave}
>
	<!-- The playing step's surface, gliding to the next; the bar along its
	     bottom edge is the step's progress, with the surface as its track. -->
	{#if stepRect}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute overflow-hidden bg-foreground/[0.05]"
			{@attach motion(() => ({
				initial: false,
				animate: {
					left: stepRect.left,
					top: stepRect.top,
					width: stepRect.width,
					height: stepRect.height,
					borderRadius,
				},
				transition: spring.moderate,
			}))}
		>
			<span class="absolute bottom-0 left-0 h-0.5 bg-foreground/20" style:width="{progress * 100}%"
			></span>
		</span>
	{/if}
	{#if hoverRect}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute bg-foreground/[0.04]"
			{@attach motion(() => ({
				initial: { ...hoverRect, borderRadius, opacity: 0 },
				animate: { ...hoverRect, borderRadius, opacity: 1 },
				transition: HOVER_TRANSITION,
			}))}
			out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
		></span>
	{/if}
	{#each SKILL_STEPS as s, i (s.title)}
		<li class="flex">
			<button
				{@attach register(i)}
				type="button"
				onclick={() => seek(i)}
				aria-current={i === step ? 'step' : undefined}
				class="relative flex w-full cursor-pointer flex-col p-3 text-left outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]"
				style:border-radius="{borderRadius}px"
			>
				<!-- The selected weight on the playing step; the weight tokens
				     hold the width, so nothing shifts. -->
				<span
					class={cn(
						'transition-[color,font-variation-settings] duration-80',
						typeClass('subtitle', sizeVariant()),
						i === step || i === hovered ? 'text-foreground' : 'text-muted-foreground',
					)}
					style:font-variation-settings={i === step ? fontWeights.semibold : fontWeights.normal}
				>
					{s.title}
				</span>
			</button>
		</li>
	{/each}
</ol>
