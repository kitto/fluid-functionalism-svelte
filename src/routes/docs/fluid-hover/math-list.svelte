<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ 6c7bfa59 (MathList) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Demo 2: show the math
	// ---------------------------------------------------------------------------
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import FluidRow from './fluid-row.svelte';
	import { ROWS } from './demos.js';

	let { showMath }: { showMath: boolean } = $props();

	let container = $state<HTMLDivElement | null>(null);
	const shape = useShape();
	const hover = useFluidHover(
		() => container,
		() => ({ nearest: true }),
	);
	let cursorY = $state<number | null>(null);

	const rect = $derived(
		hover.isMeasured && hover.activeIndex !== null
			? (hover.itemRects[hover.activeIndex] ?? null)
			: null,
	);
	const centers = $derived(
		hover.isMeasured
			? ROWS.map((_, i) => {
					const r = hover.itemRects[i];
					return r ? r.top + r.height / 2 : null;
				})
			: [],
	);
	// The highlight flips where the cursor crosses the midpoint between two
	// neighbouring centers.
	const boundaries = $derived(
		centers.flatMap((c, i) => {
			const next = centers[i + 1];
			return c !== null && next != null ? [(c + next) / 2] : [];
		}),
	);
	const winner = $derived(rect ? rect.top + rect.height / 2 : null);
	const distance = $derived(
		cursorY !== null && winner !== null ? Math.round(Math.abs(cursorY - winner)) : null,
	);
</script>

<div
	bind:this={container}
	class="relative flex w-full flex-col gap-1 px-2 py-6"
	role="presentation"
	onmouseenter={hover.handlers.onmouseenter}
	onmouseleave={() => {
		hover.handlers.onmouseleave();
		cursorY = null;
	}}
	onmousemove={(e) => {
		hover.handlers.onmousemove(e);
		const box = container?.getBoundingClientRect();
		if (box) cursorY = e.clientY - box.top;
	}}
>
	<FluidHoverHighlight {hover} class={shape.bg} />
	{#each ROWS as label, i (label)}
		<FluidRow index={i} registerItem={hover.registerItem}>{label}</FluidRow>
	{/each}

	{#if showMath}
		<div class="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
			<!-- Midpoints between centers: the highlight flips here -->
			{#each boundaries as y (y)}
				<div
					class="absolute left-2 right-2 border-t border-dashed border-foreground/20"
					style:top="{y}px"
				></div>
			{/each}
			<!-- Cursor -->
			{#if cursorY !== null}
				<div
					class="absolute left-2 right-2 h-px bg-[color:var(--focus-ring,#6B97FF)] opacity-70"
					style:top="{cursorY}px"
				></div>
			{/if}
			<!-- Rail: one dot per row center, and the distance to the winner -->
			<div class="absolute inset-y-0 right-5 w-0">
				{#each centers as c, i (ROWS[i])}
					{#if c !== null}
						<div
							class={cn(
								'absolute left-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors',
								i === hover.activeIndex
									? 'bg-[color:var(--focus-ring,#6B97FF)]'
									: 'bg-foreground/25',
							)}
							style:top="{c}px"
						></div>
					{/if}
				{/each}
				{#if cursorY !== null && winner !== null && distance !== null}
					<div
						class="absolute left-0 w-px -translate-x-1/2 bg-[color:var(--focus-ring,#6B97FF)]"
						style:top="{Math.min(cursorY, winner)}px"
						style:height="{Math.abs(cursorY - winner)}px"
					></div>
					<span
						class="absolute left-0 -translate-x-[calc(100%+8px)] -translate-y-1/2 whitespace-nowrap font-mono text-[11px] leading-3.5 text-foreground"
						style:top="{(cursorY + winner) / 2}px"
					>
						{distance}px
					</span>
				{/if}
			</div>
		</div>
	{/if}
</div>
