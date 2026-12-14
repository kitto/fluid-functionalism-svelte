<!-- Ported from mickadesign/fluid-functionalism tests/standard-hover-hook.test.tsx @ d26eb157 (List) -->
<script lang="ts">
	import { useFluidHover } from '../../../registry/standard/hooks/use-fluid-hover.svelte.js';
	import Row from './Row.svelte';

	let { onRowClick }: { onRowClick: (i: number) => void } = $props();
	let ref = $state<HTMLDivElement | null>(null);
	const hover = useFluidHover(
		() => ref,
		() => ({ nearest: true }),
	);
</script>

<div bind:this={ref} data-testid="list" data-active={hover.activeIndex ?? ''} {...hover.handlers}>
	<span data-testid="gap">gap</span>
	{#each [0, 1, 2] as i (i)}
		<Row index={i} register={hover.registerItem} onClick={() => onRowClick(i)} />
	{/each}
</div>
