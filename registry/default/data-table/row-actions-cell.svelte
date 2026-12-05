<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (rowActionsColumn cell) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Row } from '@tanstack/table-core';
	import DataTableRowActions from './data-table-row-actions.svelte';

	let {
		items,
		row,
		label,
	}: { items: Snippet<[Row<unknown>]>; row: Row<unknown>; label?: string } = $props();
</script>

<DataTableRowActions {label}>{@render items(row)}</DataTableRowActions>
