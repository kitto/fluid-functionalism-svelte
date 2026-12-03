<!-- Fixture for tests/use-fluid-hover-click.test.ts: upstream's `BoxedRow`, a box around a button
     (the sidebar's row shape). -->
<script lang="ts">
	import {
		useRegisterFluidHoverItem,
		type UseFluidHoverReturn,
	} from '#lib/hooks/use-fluid-hover.svelte.js';

	let {
		index,
		registerItem,
		onClick,
	}: {
		index: number;
		registerItem: UseFluidHoverReturn['registerItem'];
		onClick?: () => void;
	} = $props();
	let ref = $state<HTMLDivElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);
</script>

<div bind:this={ref} data-testid={`row-${index}`}>
	<button type="button" onclick={() => onClick?.()}>
		Row {index}
	</button>
</div>
