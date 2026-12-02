<!-- Fixture for tests/use-fluid-hover-click.test.ts: upstream's `Row`. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		useRegisterFluidHoverItem,
		type UseFluidHoverReturn,
	} from '#lib/hooks/use-fluid-hover.svelte.js';

	let {
		index,
		registerItem,
		onClick,
		children,
	}: {
		index: number;
		registerItem: UseFluidHoverReturn['registerItem'];
		onClick?: () => void;
		children?: Snippet;
	} = $props();
	let ref = $state<HTMLDivElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);
</script>

<div bind:this={ref} data-testid={`row-${index}`} onclick={() => onClick?.()} role="none">
	{#if children}{@render children()}{:else}Row {index}{/if}
</div>
