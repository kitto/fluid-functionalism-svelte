<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 6c7bfa59 (NavSlot) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		useRegisterFluidHoverItem,
		type UseFluidHoverReturn,
	} from '#lib/hooks/use-fluid-hover.svelte.js';

	let {
		index,
		registerItem,
		children,
	}: {
		index: number;
		registerItem: UseFluidHoverReturn['registerItem'];
		children: Snippet;
	} = $props();
	let ref = $state<HTMLSpanElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);
</script>

<!-- One day column wide, the button centered in it like a day in its cell;
     the highlight measures the button's box, not the column. -->
<span class="flex w-[var(--calendar-col,var(--cell-size))] justify-center">
	<span bind:this={ref} class="relative flex">
		{@render children()}
	</span>
</span>
