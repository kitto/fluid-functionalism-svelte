<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ 6c7bfa59 (SelectGroup) -->
<script lang="ts">
	import { useSelectCollector, type SelectGroupProps } from './select.js';

	let { children, class: className, ...props }: SelectGroupProps = $props();

	// Svelte: the collecting pass walks into the group for its items and draws nothing else.
	const collecting = useSelectCollector() !== null;
</script>

{#if collecting}
	{@render children?.()}
{:else}
	<div role="group" class={className} {...props}>
		{@render children?.()}
	</div>
{/if}
