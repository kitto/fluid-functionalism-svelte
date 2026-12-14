<!-- Ported from mickadesign/fluid-functionalism tests/standard-hover-hook.test.tsx @ d26eb157 (Row) -->
<script lang="ts">
	import { useRegisterFluidHoverItem } from '../../../registry/standard/hooks/use-fluid-hover.svelte.js';

	let {
		index,
		register,
		onClick,
	}: {
		index: number;
		register: (i: number, el: HTMLElement | null, owner?: HTMLElement) => void;
		onClick: () => void;
	} = $props();
	let ref = $state<HTMLButtonElement | null>(null);
	useRegisterFluidHoverItem(
		() => register,
		() => index,
		() => ref,
	);
</script>

<button bind:this={ref} data-testid="row-{index}" onclick={onClick}>
	Row {index}
</button>
