<!-- Ported from mickadesign/fluid-functionalism registry/default/table.tsx @ 033f95e7 (TableCell) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { TableCellProps } from './table.svelte.js';

	let { class: className, ref = $bindable(null), children, ...props }: TableCellProps = $props();
	const sizeClasses = useSize();
</script>

<!-- Muted at rest, foreground on the lit row, on the same 80ms as the
     border fade. Same padding as TableHead so every row shares a height. -->
<td
	bind:this={ref}
	class={cn(
		'text-muted-foreground transition-colors duration-80 group-[.is-active]/row:text-foreground',
		'py-(--table-cell-py)',
		sizeClasses.variant === 'compact' ? 'px-2.5' : 'px-3',
		className,
	)}
	{...props}>{@render children?.()}</td
>
