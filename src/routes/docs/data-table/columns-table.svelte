<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ 6c7bfa59 (ColumnsTable) -->
<script lang="ts">
	import {
		useDataTable,
		DataTable,
		DataTableTitle,
		DataTableViewOptions,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import { useFontsReady } from '#lib/docs/use-fonts-ready.svelte.js';
	import { useLoop, usePlayback, useScriptCursor } from '#lib/docs/hero-shared.svelte.js';
	import CursorLayer from './cursor-layer.svelte';
	import { dragSteps } from './scripted.svelte.js';
	import { sortHeader } from './columns.js';
	import { MEMBERS, shortDay, type Member } from './demo-data.js';

	// `meta.label` names a column where its header is a component: in the
	// Columns menu, and on the header's copy while it is dragged.
	const layoutColumns: ColumnDef<Member>[] = [
		{
			accessorKey: 'name',
			header: sortHeader('Name'),
			enableHiding: false,
			meta: { label: 'Name' },
		},
		{ accessorKey: 'email', header: sortHeader('Email'), meta: { label: 'Email', lines: 1 } },
		{ accessorKey: 'role', header: sortHeader('Role'), meta: { label: 'Role' } },
		{ accessorKey: 'status', header: sortHeader('Status'), meta: { label: 'Status' } },
		{
			accessorKey: 'lastActive',
			header: sortHeader('Last active'),
			cell: ({ row }) => shortDay(row.original.lastActive),
			meta: { label: 'Last active', className: 'tabular-nums whitespace-nowrap' },
		},
	];

	const data = MEMBERS.slice(0, 6);
	const table = useDataTable(() => ({
		data,
		columns: layoutColumns,
		getRowId: (m) => m.id,
		// The section opens on a layout already changed: Status moved up
		// beside the name. (Widths start from the content; a saved
		// `columnSizing` would need every column's.)
		initialState: { columnOrder: ['name', 'status', 'email', 'role', 'lastActive'] },
	}));
	const ready = useFontsReady();
	// Left alone, the section plays itself: a cursor drags Status past
	// Email, then back beside the name. A visitor's pointer (or keyboard
	// focus) inside takes over, and the script lets go of whatever it held.
	const { rootRef, playing, bind } = usePlayback({ stopOnUse: true });
	const on = $derived(playing() && ready());
	const cursor = useScriptCursor(rootRef, () => on);
	const steps = [
		...dragSteps(
			cursor,
			'thead th[data-column-id=status]',
			'thead th[data-column-id=email]',
			{ x: 24 },
			1600,
		),
		...dragSteps(
			cursor,
			'thead th[data-column-id=status]',
			'thead th[data-column-id=name]',
			{ x: 24 },
			2000,
		),
	];
	useLoop(
		() => on,
		() => steps,
		() => cursor.release(true),
	);
</script>

<div bind:this={rootRef.current} class="flex w-full flex-col gap-2" {...bind}>
	<div class="mb-1 flex flex-wrap items-center gap-1">
		<DataTableTitle as="h3" {table} class="font-heading-display">Members</DataTableTitle>
		<DataTableViewOptions {table} class="ml-auto" />
	</div>
	<DataTable {table} resizeColumns reorderColumns loading={!ready()} loadingRows={6} />
	<CursorLayer {rootRef} {cursor} playing={on} />
</div>
