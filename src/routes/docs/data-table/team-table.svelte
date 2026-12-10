<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ d26eb157 (TeamTable) -->
<script lang="ts">
	import type { Row } from '@tanstack/table-core';
	import {
		useDataTable,
		DataTable,
		DataTableFilters,
		DataTableFilterChips,
		DataTableTitle,
		DataTableViewOptions,
		DataTableSearch,
		DataTablePagination,
		DataTableSelectionBar,
		useUndoableRows,
		selectColumn,
		rowActionsColumn,
		renderSnippet,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import { useFiltersPreference } from '#lib/docs/filters-preference.svelte.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { showUndoToast } from '#lib/docs/settings-toast.js';
	import { useFontsReady } from '#lib/docs/use-fonts-ready.svelte.js';
	import { badgeCell } from './cells.svelte';
	import { sortHeader } from './columns.js';
	import {
		MEMBERS,
		ROLE_COLOR,
		STATUS_COLOR,
		badgeOptions,
		shortDay,
		type Member,
	} from './demo-data.js';

	const icons = useIcons();
	// Every change is a step ⌘Z takes back (focus in the table) or the
	// toast's Undo does.
	const history = useUndoableRows(MEMBERS, { getId: (m) => m.id });
	const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;
	const update = (ids: string[], change: Partial<Member>, label: string) =>
		history.apply(label, (old) => old.map((m) => (ids.includes(m.id) ? { ...m, ...change } : m)));
	const remove = (ids: string[]) => {
		const label = `Removed ${people(ids.length)}`;
		const before = history.stepCount;
		history.remove(ids, label);
		showUndoToast(label, () => history.undoTo(before));
	};

	const columns: ColumnDef<Member>[] = [
		selectColumn<Member>(),
		{
			accessorKey: 'name',
			header: sortHeader('Name'),
			enableHiding: false,
		},
		{ accessorKey: 'email', header: 'Email', meta: { lines: 1 } },
		{
			accessorKey: 'role',
			header: sortHeader('Role'),
			cell: ({ row }) =>
				renderSnippet(badgeCell, { text: row.original.role, color: ROLE_COLOR[row.original.role] }),
			// The filter lists the roles with their badge's dot.
			meta: { filter: { type: 'options', options: badgeOptions(ROLE_COLOR) } },
		},
		{
			accessorKey: 'status',
			header: sortHeader('Status'),
			cell: ({ row }) =>
				renderSnippet(badgeCell, {
					text: row.original.status,
					color: STATUS_COLOR[row.original.status],
				}),
			meta: { filter: { type: 'options', options: badgeOptions(STATUS_COLOR) } },
		},
		{
			accessorKey: 'lastActive',
			header: sortHeader('Last active'),
			cell: ({ row }) => shortDay(row.original.lastActive),
			meta: { label: 'Last active', className: 'tabular-nums whitespace-nowrap w-full' },
		},
		rowActionsColumn<Member>(rowMenu),
	];

	// The chips row, shown or hidden as the reader last left it.
	const filtersPreference = useFiltersPreference(false, () => table);
	const table = useDataTable(() => ({
		...filtersPreference,
		data: history.rows,
		columns,
		pageSize: 8,
		getRowId: (m) => m.id,
		// The section opens on what it shows: three people already selected,
		// so the fill that merges touching rows and the actions bar are there.
		initialState: { rowSelection: { '2': true, '3': true, '5': true } },
	}));
	// Skeleton rows until the fonts are in: see useFontsReady.
	const ready = useFontsReady();
</script>

{#snippet rowMenu(row: Row<Member>)}
	<MenuItem
		index={0}
		label="Make admin"
		onSelect={() =>
			update([row.original.id], { role: 'Admin' }, `Made ${row.original.name} an admin`)}
	/>
	<MenuItem index={1} label="Remove" destructive onSelect={() => remove([row.original.id])} />
{/snippet}

<div class="flex w-full flex-col gap-2">
	<div class="mb-1 flex flex-wrap items-center gap-1">
		<!-- h3 here: the docs section above is the h2. -->
		<DataTableTitle as="h3" {table} class="font-heading-display">Team</DataTableTitle>
		<span class="ml-auto"></span>
		<!-- The icons share one tooltip bubble that glides between them. -->
		<TooltipGroup>
			<DataTableFilters {table} />
			<DataTableViewOptions {table} />
			<DataTableSearch {table} column="name" placeholder="Search people…" />
		</TooltipGroup>
	</div>
	<DataTableFilterChips {table} />
	<DataTable
		{table}
		loading={!ready()}
		loadingRows={8}
		onUndo={history.undo}
		onRedo={history.redo}
	/>
	<DataTablePagination {table} pageSizes={[]} />
	<DataTableSelectionBar
		{table}
		actions={(rows) => {
			const ids = rows.map((r) => r.original.id);
			return [
				{
					value: 'admin',
					label: 'Make admins',
					icon: icons.shield,
					onSelect: () => update(ids, { role: 'Admin' }, `Made ${people(ids.length)} admins`),
				},
				{
					value: 'suspend',
					label: 'Suspend',
					icon: icons.lock,
					onSelect: () => update(ids, { status: 'Suspended' }, `Suspended ${people(ids.length)}`),
				},
				{
					value: 'remove',
					label: 'Remove from team',
					icon: icons.x,
					destructive: true,
					onSelect: () => {
						remove(ids);
						table.resetRowSelection();
					},
				},
			];
		}}
	/>
</div>
