<!-- Ported from mickadesign/fluid-functionalism registry/default/table.tsx @ 6c7bfa59 (TableRow) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import {
		useFluidHoverSelect,
		useRegisterFluidHoverItem,
	} from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useTableContext, type TableRowProps } from './table.svelte.js';

	let {
		index,
		keepRule = false,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...props
	}: TableRowProps = $props();
	const ctx = useTableContext();

	useRegisterFluidHoverItem(
		() => ctx?.registerItem,
		() => index,
		() => ref,
	);

	const isBodyRow = $derived(index !== undefined);
	// Each row draws only its bottom border, so the lit row's top edge is the
	// border of the row above it. Both hide under the highlight (Table sets
	// data-under-highlight as its fill covers them), so it has no rule along
	// or through it. Row 0's top edge is the header's border.
	const lit = useFluidHoverSelect(ctx?.activeStore, (active) => isBodyRow && active === index);
	// A selected row, and the row above it, drop their rule too, so a
	// selected run is one block with no lines through or over it.
	const hideBorder = $derived.by(() => {
		const selected = ctx?.selected;
		const nextIndex = index !== undefined ? index + 1 : 0;
		const bySelection =
			!!selected && ((index !== undefined && selected.has(index)) || selected.has(nextIndex));
		return bySelection && !(keepRule && !isBodyRow);
	});
</script>

<!-- Borders fade over 80ms instead of popping as the highlight moves.
     `is-active` lets every cell read the lit state through the row.
     Weight goes through the variable font's axis with the same values
     every component uses: semibold header, normal body. -->
<tr
	bind:this={ref}
	data-fluid-hover-index={index}
	class={cn(
		'group/row relative z-10 *:border-b *:transition-[border-color] *:duration-80',
		'group-data-snap-rules/table:*:duration-0',
		hideBorder
			? '*:border-transparent'
			: '*:border-accent/40 data-[under-highlight]:*:border-transparent data-[under-highlight]:*:duration-0',
		lit() && 'is-active',
		className,
	)}
	{style}
	style:font-variation-settings={isBodyRow ? fontWeights.normal : fontWeights.semibold}
	{...props}>{@render children?.()}</tr
>
