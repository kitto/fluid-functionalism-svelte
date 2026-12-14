<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ d26eb157 (FluidRow) -->
<script lang="ts">
	// Svelte: also CostDemo's CostRow, the same row. Upstream memoizes that one so a parent render
	// skips the 200 rows; a Svelte row only updates for what it reads.
	import type { Snippet } from 'svelte';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { rowClass } from './demos.js';

	let {
		index,
		registerItem,
		children,
	}: {
		index: number;
		registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
		children: Snippet;
	} = $props();

	let ref = $state<HTMLButtonElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);
</script>

<button bind:this={ref} type="button" class={rowClass}>
	{@render children()}
</button>
