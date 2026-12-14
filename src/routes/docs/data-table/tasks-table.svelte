<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ d26eb157 (TasksTable) -->
<script lang="ts">
	import {
		useDataTable,
		DataTable,
		DataTableFilters,
		DataTableFilterChips,
		DataTableTitle,
		useUndoableRows,
		selectColumn,
		renderSnippet,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import { useFiltersPreference } from '#lib/docs/filters-preference.svelte.js';
	import { useFontsReady } from '#lib/docs/use-fonts-ready.svelte.js';
	import {
		clickStep,
		firePointer,
		useLoop,
		usePlayback,
		useScriptCursor,
	} from '#lib/docs/hero-shared.svelte.js';
	import CursorLayer from './cursor-layer.svelte';
	import { retypeSteps, useScriptFocus, useScriptRows } from './scripted.svelte.js';
	import { badgeCell } from './cells.svelte';
	import { sortHeader } from './columns.js';
	import {
		STATUS_OPTIONS,
		TASKS,
		TASK_RENAMED,
		TASK_STATUS_COLOR,
		type Task,
	} from './demo-data.js';

	const taskColumns: ColumnDef<Task>[] = [
		selectColumn<Task>(),
		{
			accessorKey: 'title',
			header: sortHeader('Task'),
			meta: { editor: 'text', className: 'w-full min-w-56' },
		},
		{
			accessorKey: 'status',
			header: sortHeader('Status'),
			cell: ({ row }) =>
				renderSnippet(badgeCell, {
					text: row.original.status,
					color: TASK_STATUS_COLOR[row.original.status] ?? 'gray',
				}),
			// A floor of 112px: room for the longest status, "In progress", which
			// the column was otherwise cut short of when the table is tight.
			meta: { className: 'min-w-28', editor: { type: 'select', options: STATUS_OPTIONS } },
		},
		{
			accessorKey: 'estimate',
			header: sortHeader('Points'),
			meta: {
				label: 'Points',
				className: 'tabular-nums',
				editor: { type: 'number', options: [1, 2, 3, 5, 8, 13] },
			},
		},
		{
			accessorKey: 'due',
			header: sortHeader('Due'),
			meta: { className: 'whitespace-nowrap', editor: 'date' },
		},
		{
			accessorKey: 'labels',
			header: 'Labels',
			enableSorting: false,
			meta: {
				className: 'min-w-56',
				editor: {
					type: 'tags',
					options: ['API', 'Bug', 'Design', 'Docs', 'Research', 'Web'],
					creatable: true,
				},
			},
		},
		{
			accessorKey: 'link',
			header: 'Spec',
			meta: { lines: 1, className: 'min-w-52', editor: { type: 'text', link: true } },
		},
	];

	// Each edit is a step ⌘Z takes back, as in the playground.
	const history = useUndoableRows(TASKS, { getId: (t) => t.id });
	// The script's rename stays out of that history: see useScriptRows.
	const script = useScriptRows(
		() => history.rows,
		(a, b) => a.every((t, i) => t.title === b[i]?.title),
	);
	const ready = useFontsReady();
	// The chips row, shown or hidden as the reader last left it.
	const filtersPreference = useFiltersPreference(false, () => table);
	const table = useDataTable(() => ({
		...filtersPreference,
		data: script.rows,
		columns: taskColumns,
		getRowId: (t) => t.id,
	}));
	// Left alone, the section plays itself: a cursor clicks the first task's
	// name and retypes its last word, then puts it back. An editor only
	// exists focused, so the script takes focus, and only while nobody else
	// holds it; it hands it back to the page after each edit.
	const { rootRef, playing, bind } = usePlayback({ stopOnUse: true });
	const focus = useScriptFocus(rootRef, bind);
	const on = $derived(playing() && ready() && !focus.paused());
	const cursor = useScriptCursor(rootRef, () => on);
	const nameCell = 'tbody tr[data-row-id="t1"] td[data-column-id=title]';
	const editor = () => {
		const active = document.activeElement;
		const field = active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement;
		return focus.scripting.current && field && rootRef.current?.contains(active) ? active : null;
	};
	let wake: ReturnType<typeof setTimeout> | undefined;
	const openEditor = () => {
		const cell = rootRef.current?.querySelector(nameCell);
		if (!cell || !focus.take()) return;
		const at = cursor.tip();
		// On the cell, as a press on its padding is: the editor mounts, then
		// the click that follows focuses it.
		firePointer(cell, 'pointerdown', at, 1);
		wake = setTimeout(
			() =>
				cell.dispatchEvent(
					new MouseEvent('click', {
						bubbles: true,
						cancelable: true,
						clientX: at.x,
						clientY: at.y,
					}),
				),
			120,
		);
	};
	const closeEditor = () => {
		clearTimeout(wake);
		// Leaving the field commits it.
		editor()?.blur();
		focus.giveBack();
	};
	const edit = (from: string, to: string, holdMs: number) => [
		...clickStep(cursor, nameCell, 0, openEditor, 500),
		...retypeSteps(editor, from, to, 500),
		{ ms: holdMs, run: closeEditor },
	];
	const steps = [
		...edit(TASKS[0].title, TASK_RENAMED, 1600),
		...edit(TASK_RENAMED, TASKS[0].title, 2200),
	];
	useLoop(
		() => on,
		() => steps,
		() => {
			closeEditor();
			// A visitor took over: they find their own rows.
			script.clear();
		},
	);
</script>

<div bind:this={rootRef.current} class="flex w-full flex-col gap-2" {...focus.bind}>
	<CursorLayer {rootRef} {cursor} playing={on} />
	<div class="mb-1 flex flex-wrap items-center gap-1">
		<DataTableTitle as="h3" {table} class="font-heading-display">Tasks</DataTableTitle>
		<DataTableFilters {table} class="ml-auto" />
	</div>
	<DataTableFilterChips {table} />
	<DataTable
		{table}
		resizeColumns
		loading={!ready()}
		loadingRows={6}
		onCellEdit={({ row, columnId, value }) => {
			const change = (old: Task[]) =>
				old.map((t) => (t.id === row.original.id ? { ...t, [columnId]: value } : t));
			if (focus.scripting.current) script.change(change);
			else
				history.apply(
					`Edited ${row.original.title}`,
					change,
					// A burst of typing in one cell is one step.
					`${row.original.id}:${columnId}`,
				);
		}}
		onUndo={history.undo}
		onRedo={history.redo}
	/>
</div>
