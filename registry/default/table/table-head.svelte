<!-- Ported from mickadesign/fluid-functionalism registry/default/table.tsx @ 6c7bfa59 (TableHead) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useTableContext, type TableHeadProps } from './table.svelte.js';

	let {
		hoverIndex,
		class: className,
		ref = $bindable(null),
		children,
		...props
	}: TableHeadProps = $props();
	const sizeClasses = useSize();
	const ctx = useTableContext();
	useRegisterFluidHoverItem(
		() => ctx?.registerHead,
		() => hoverIndex,
		() => ref,
	);
</script>

<th
	bind:this={ref}
	data-head-hover={hoverIndex !== undefined || undefined}
	class={cn(
		'text-left text-foreground',
		// py + line box lands the row on the ladder (36px / 28px).
		'py-(--table-cell-py)',
		sizeClasses.variant === 'compact' ? 'px-2.5' : 'px-3',
		className,
	)}
	{...props}>{@render children?.()}</th
>
