<!-- Ours: a list on the site's hover hook, which follows the Hover setting. -->
<script lang="ts">
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useHoverMode } from '#lib/docs/hover-mode.svelte.js';
	import Row from '../standard-hover/Row.svelte';

	let { testId = 'list' }: { testId?: string } = $props();
	let ref = $state<HTMLDivElement | null>(null);
	const hover = useFluidHover(() => ref);
	const mode = useHoverMode();
</script>

<div
	bind:this={ref}
	data-testid={testId}
	data-mode={mode()}
	data-active={hover.activeIndex ?? ''}
	{...hover.handlers}
>
	{#each [0, 1, 2] as i (i)}
		<Row index={i} register={hover.registerItem} onClick={() => {}} />
	{/each}
</div>
