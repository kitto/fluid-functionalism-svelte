<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (selectColumn cell, PointerTooltip) -->
<script lang="ts">
	import type { Row, Table } from '@tanstack/table-core';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import SelectHit from './select-hit.svelte';
	import {
		SELECT_REVEAL,
		SELECT_REVEAL_CARRIED,
		selectRange,
		selectionAnchors,
		startDragSelect,
	} from './data-table.svelte.js';

	let { table, row }: { table: Table<unknown>; row: Row<unknown> } = $props();
	const selected = $derived(row.getIsSelected());
	const canSelect = $derived(row.getCanSelect());
	// For the pointer only (PointerTooltip).
	let hovered = $state(false);
</script>

<!-- Names the next click, with the key that does the same from the row.
     Over the row above: the pointer passes through to it. -->
<Tooltip
	hoverable={false}
	side="top"
	content={selected ? 'Unselect' : 'Select'}
	shortcut="X"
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
			class={canSelect ? SELECT_REVEAL_CARRIED : SELECT_REVEAL}
			disabled={!canSelect}
			onToggle={() => row.toggleSelected()}
			onPress={(e) => startDragSelect(e, table, row)}
			style="touch-action: none"
			onclick={(e: MouseEvent) => {
				// Shift-click selects (or clears) every row from the last one
				// clicked to this one, to match this row's new state.
				const anchor = selectionAnchors.get(table.getState);
				// A range needs its anchor on this page; otherwise the click is a
				// plain toggle (and becomes the new anchor).
				const onPage = !!anchor && table.getRowModel().rows.some((r) => r.id === anchor);
				if (e.shiftKey && anchor && onPage && anchor !== row.id) {
					e.preventDefault();
					selectRange(table, anchor, row.id, !row.getIsSelected());
				}
				selectionAnchors.set(table.getState, row.id);
			}}
		>
			<Checkbox
				aria-label="Select row"
				checked={selected}
				indeterminate={!selected && row.getIsSomeSelected()}
				disabled={!canSelect}
				onCheckedChange={(checked) => row.toggleSelected(checked)}
			/>
		</SelectHit>
	{/snippet}
</Tooltip>
