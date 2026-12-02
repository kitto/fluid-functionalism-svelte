<!-- Fixture for tests/fluid-hover-row-renders.test.ts: upstream's `List` with its rows. -->
<script lang="ts">
	import { useFluidHover, type UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';
	import SelectRow from './SelectRow.svelte';

	let {
		count,
		expose,
		onRender,
	}: {
		count: number;
		expose: (hover: UseFluidHoverReturn) => void;
		onRender: (id: string) => void;
	} = $props();
	let ref = $state<HTMLDivElement | null>(null);
	const hover = useFluidHover(() => ref);
	$effect.pre(() => expose(hover));
</script>

<div bind:this={ref}>
	{#each { length: count }, i (i)}
		<SelectRow
			index={i}
			activeStore={hover.activeStore}
			registerItem={hover.registerItem}
			{onRender}
		/>
	{/each}
</div>
