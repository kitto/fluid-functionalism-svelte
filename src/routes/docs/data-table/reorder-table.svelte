<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ 033f95e7 (ReorderTable) -->
<script lang="ts">
	import {
		useDataTable,
		DataTable,
		DataTableTitle,
		useUndoableRows,
		selectColumn,
		rowHandleColumn,
		moveRows,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import { useLoop, usePlayback, useScriptCursor } from '#lib/docs/hero-shared.svelte.js';
	import CursorLayer from './cursor-layer.svelte';
	import { dragSteps, useScriptRows } from './scripted.svelte.js';
	import { STEPS, type Step } from './demo-data.js';

	// Each move is a step ⌘Z takes back.
	const history = useUndoableRows(STEPS, { getId: (s) => s.id });
	// No sortable headers: a sorted column would decide the order instead.
	const columns: ColumnDef<Step>[] = [
		rowHandleColumn<Step>(),
		selectColumn<Step>(),
		{ accessorKey: 'step', header: 'Step', enableSorting: false, meta: { className: 'w-full' } },
		{ accessorKey: 'owner', header: 'Owner', enableSorting: false },
		{ accessorKey: 'when', header: 'When', enableSorting: false },
	];
	// The script's moves stay out of that history: see useScriptRows.
	const script = useScriptRows(
		() => history.rows,
		(a, b) => a.every((s, i) => s.id === b[i]?.id),
	);
	const table = useDataTable(() => ({
		data: script.rows,
		columns,
		getRowId: (s) => s.id,
		// Two steps already selected: drag either and both move.
		initialState: { rowSelection: { '3': true, '4': true } },
	}));
	// Left alone, the section plays itself: a cursor carries the two
	// selected steps down the list by one's handle, then back. Rows are named
	// by id, so a pass cut short (a visitor took over) still ends in order.
	const { rootRef, playing, bind } = usePlayback({ stopOnUse: true });
	const cursor = useScriptCursor(rootRef, playing);
	const handleOf = (id: string) => `tbody tr[data-row-id="${id}"] td[data-column-id=drag]`;
	const steps = [
		// Carried straight down the handles' column, and dropped on the
		// lower half of a row: after it.
		...dragSteps(cursor, handleOf('3'), handleOf('6'), { y: 10 }, 1600),
		...dragSteps(cursor, handleOf('3'), handleOf('2'), { y: 10 }, 2000),
	];
	useLoop(
		playing,
		() => steps,
		() => {
			cursor.release(true);
			// A visitor took over: they find their own rows.
			script.clear();
		},
	);
</script>

<div bind:this={rootRef.current} class="flex w-full flex-col gap-2" {...bind}>
	<DataTableTitle as="h3" {table} class="mb-1 font-heading-display">Launch checklist</DataTableTitle
	>
	<CursorLayer {rootRef} {cursor} playing={playing()} />
	<DataTable
		{table}
		onRowReorder={(move) => {
			// Only the script drops while it plays: a visitor's press stops it.
			if (playing()) script.change((rows) => moveRows(rows, move));
			else
				history.apply(
					move.rows.length === 1 ? 'Moved a row' : `Moved ${move.rows.length} rows`,
					(rows) => moveRows(rows, move),
				);
		}}
		onUndo={history.undo}
		onRedo={history.redo}
	/>
</div>
