<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (selectColumn header, PointerTooltip) -->
<script lang="ts">
	import type { Table } from '@tanstack/table-core';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import SelectHit from './select-hit.svelte';
	import { SELECT_REVEAL, selectAllRows, selectableRows } from './data-table.svelte.js';

	let { table }: { table: Table<unknown> } = $props();

	// Every row the search leaves, on every page: a page is a view, not
	// a scope, so "all" means the whole result.
	const rows = $derived(selectableRows(table));
	const all = $derived(rows.length > 0 && rows.every((r) => r.getIsSelected()));
	const some = $derived(!all && rows.some((r) => r.getIsSelected()));
	// Counted so "all" never reads as more (or fewer) than it is: the
	// top-level rows, the number the footer shows.
	const count = $derived(table.getFilteredRowModel().rows.filter((r) => r.getCanSelect()).length);
	// A Tooltip that opens for the pointer only (PointerTooltip). Arrow keys step focus from
	// box to box down the rows, and a bubble on each one they land on (with
	// the pointer still resting on the box above) read as two tooltips.
	let hovered = $state(false);
</script>

<!-- The tooltip names what the next click does: a dash selects the
     rest, a check clears it. Its trigger is the hit area, not the
     box, so it works whichever primitive the box is built on. For the
     pointer only, as the rows' boxes: focused again after Escape
     clears a selection, it opened with the pointer far away. -->
<Tooltip
	content="{all ? 'Unselect' : 'Select'} all {count}"
	side="top"
	hoverable={false}
	forceOpen={hovered ? undefined : false}
>
	{#snippet children(props)}
		<SelectHit
			{...props}
			onpointerenter={(e) => {
				(props.onpointerenter as ((e: PointerEvent) => void) | undefined)?.(e);
				hovered = true;
			}}
			onpointerleave={(e) => {
				(props.onpointerleave as ((e: PointerEvent) => void) | undefined)?.(e);
				hovered = false;
			}}
			class={SELECT_REVEAL}
			onToggle={() => selectAllRows(table, !all)}
		>
			<Checkbox
				aria-label="Select all rows"
				checked={all}
				indeterminate={some}
				onCheckedChange={(checked) => selectAllRows(table, checked)}
				onkeydown={(e: KeyboardEvent) => {
					// Enter selects too, as Space does: tabbed to, the box is the
					// header's one control, and Enter there did nothing.
					if (e.key !== 'Enter' || e.repeat) return;
					e.preventDefault();
					e.stopPropagation();
					selectAllRows(table, !all);
				}}
			/>
		</SelectHit>
	{/snippet}
</Tooltip>
