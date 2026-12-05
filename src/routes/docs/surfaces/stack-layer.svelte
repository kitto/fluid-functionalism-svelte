<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 6c7bfa59 (buildStack, the Elevated layers) -->
<script lang="ts">
	// Svelte: upstream's buildStack loop builds the nested Elevated tree from the
	// innermost layer out; here each layer renders the next one up until `high`.
	import { cn } from '#lib/utils.js';
	import { Elevated } from '#lib/elevated/index.js';
	import Self from './stack-layer.svelte';

	let {
		level,
		high,
		boxClass,
		labelClass,
	}: {
		level: number;
		high: number;
		boxClass: string;
		labelClass: (lvl: number) => string;
	} = $props();
</script>

<!-- Innermost surface is a square; each enclosing surface wraps it with
     uniform padding, so the whole stack stays concentric squares. -->
<Elevated offset={1} data-surface={level} class={cn(boxClass, level === high && 'size-24')}>
	<span class={labelClass(level)}>surface-{level}</span>
	{#if level < high}
		<Self level={level + 1} {high} {boxClass} {labelClass} />
	{/if}
</Elevated>
