<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ d26eb157 (SelectLabel) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { typeClass, useSize } from '#lib/size-context/index.js';
	import { useSelectCollector, type SelectLabelProps } from './select.js';

	let { class: className, children, ref = $bindable(null), ...props }: SelectLabelProps = $props();

	// Svelte: nothing to draw in the collecting pass.
	const collecting = useSelectCollector() !== null;
	// Group labels are the caption role of the type scale — see /docs/sizes.
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
</script>

{#if !collecting}
	<div
		bind:this={ref}
		class={cn(
			'px-2 py-1.5 shrink-0 text-muted-foreground',
			typeClass('caption', compact ? 'compact' : 'default'),
			className,
		)}
		{...props}
	>
		{@render children?.()}
	</div>
{/if}
