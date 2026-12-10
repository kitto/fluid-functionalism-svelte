<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ d26eb157 (CostDemo) -->
<script lang="ts">
	// Svelte: Stat is the snippet below.
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import CostList from './cost-list.svelte';
	import { EMPTY_METER, FRAME_MS, type CostMeter } from './demos.js';
	import { COST_CODE } from './code.js';

	const shape = useShape();
	let meter = $state<CostMeter>(EMPTY_METER);
</script>

{#snippet stat(value: string, label: string, hint: string)}
	<div class="flex flex-col items-center gap-0.5 text-center">
		<span class="font-mono text-site-body tabular-nums text-foreground">{value}</span>
		<span class="text-site-caption text-muted-foreground">{label}</span>
		<span class="text-[11px] leading-3.5 text-muted-foreground">{hint}</span>
	</div>
{/snippet}

<ComponentPreview code={COST_CODE}>
	<div class="flex w-full max-w-md flex-col items-center gap-4">
		<div class={cn('w-full border border-border/60', shape.container)}>
			<CostList onMeter={(m) => (meter = m)} />
		</div>
		<!-- Three numbers, one per claim in the copy: the loop, the element,
		     the layout. Moves counts up so the reader sees the meter is live. -->
		<div class="grid w-full grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
			{@render stat(String(meter.moves), 'moves', 'counts as you hover')}
			{@render stat(
				`${(meter.avgMs ?? 0).toFixed(3)} ms`,
				'pick per move',
				`${(((meter.avgMs ?? 0) / FRAME_MS) * 100).toFixed(2)}% of a ${FRAME_MS.toFixed(1)} ms frame`,
			)}
			{@render stat(
				`${(meter.longestFrameMs ?? 0).toFixed(1)} ms`,
				'longest frame',
				`everything included, budget ${FRAME_MS.toFixed(1)} ms`,
			)}
			{@render stat(
				String(meter.layoutWrites),
				'layout writes',
				'a top/left animation writes 1 every frame',
			)}
		</div>
	</div>
</ComponentPreview>
