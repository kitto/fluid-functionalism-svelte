<!-- Fixture for tests/use-fluid-hover-click.test.ts: upstream's inline `Vanishing`, a row that
     unmounts inside its own click. -->
<script lang="ts">
	import { flushSync } from 'svelte';
	import { useFluidHover, type UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';
	import Row from './Row.svelte';

	let {
		clicks,
		expose,
	}: { clicks: Array<() => void>; expose: (api: UseFluidHoverReturn) => void } = $props();
	let ref = $state<HTMLDivElement | null>(null);
	let gone = $state(false);
	const api = useFluidHover(() => ref);
	$effect.pre(() => expose(api));
</script>

<div bind:this={ref} data-testid="list" role="none" {...api.handlers}>
	<Row index={0} registerItem={api.registerItem} onClick={clicks[0]} />
	{#if !gone}
		<Row
			index={1}
			registerItem={api.registerItem}
			onClick={() => {
				clicks[1]();
				flushSync(() => (gone = true));
			}}
		/>
	{/if}
</div>
