<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ 6c7bfa59 (SelectSeparator) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSelectCollector, type SelectSeparatorProps } from './select.js';

	let { class: className, ref = $bindable(null), ...props }: SelectSeparatorProps = $props();

	// Svelte: nothing to draw in the collecting pass.
	const collecting = useSelectCollector() !== null;
</script>

{#if !collecting}
	<div
		bind:this={ref}
		role="separator"
		class={cn('my-1 -mx-1 h-px shrink-0 bg-border/60', className)}
		{...props}
	></div>
{/if}
