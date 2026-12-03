<!-- Fixture for tests/fluid-hover-row-renders.test.ts: upstream's `Row`. Svelte has no Profiler;
     a "render" is a run of an effect that reads what the row renders from. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import {
		useFluidHoverSelect,
		useRegisterFluidHoverItem,
		type FluidHoverActiveStore,
		type UseFluidHoverReturn,
	} from '#lib/hooks/use-fluid-hover.svelte.js';

	let {
		index,
		activeStore,
		registerItem,
		onRender,
	}: {
		index: number;
		activeStore: FluidHoverActiveStore;
		registerItem: UseFluidHoverReturn['registerItem'];
		onRender: (id: string) => void;
	} = $props();
	let ref = $state<HTMLDivElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);
	const lit = $derived(useFluidHoverSelect(activeStore, (i) => i === index)());
	$effect(() => {
		void lit;
		untrack(() => onRender(`row-${String(index).padStart(2, '0')}`));
	});
</script>

<div bind:this={ref} data-row={index} data-lit={lit || undefined}></div>
