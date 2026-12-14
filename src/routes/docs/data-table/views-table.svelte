<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ d26eb157 (ViewsTable) -->
<script lang="ts">
	import {
		useDataTable,
		DataTable,
		DataTableFilters,
		DataTableFilterChips,
		DataTableTitle,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import { useFiltersPreference } from '#lib/docs/filters-preference.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import ViewTabs from '#lib/docs/playgrounds/view-tabs.svelte';
	import { showUndoToast } from '#lib/docs/settings-toast.js';
	import { useFontsReady } from '#lib/docs/use-fonts-ready.svelte.js';
	import { sortHeader } from './columns.js';
	import {
		EVERYONE,
		MEMBERS,
		OPEN_VIEW,
		VIEWS,
		shortDay,
		viewKey,
		type Member,
		type View,
	} from './demo-data.js';

	const viewColumns: ColumnDef<Member>[] = [
		{ accessorKey: 'name', header: sortHeader('Name') },
		{ accessorKey: 'role', header: sortHeader('Role') },
		{ accessorKey: 'status', header: sortHeader('Status') },
		{
			accessorKey: 'lastActive',
			header: sortHeader('Last active'),
			cell: ({ row }) => shortDay(row.original.lastActive),
		},
	];

	// The filter row starts tucked away, so the tabs lead (the Filter button,
	// its dot saying filters apply, brings it back), unless the reader has
	// chosen to keep filters shown.
	const filtersPreference = useFiltersPreference(true, () => table);
	const table = useDataTable(() => ({
		...filtersPreference,
		data: MEMBERS,
		columns: viewColumns,
		pageSize: 6,
		getRowId: (m) => m.id,
		initialState: VIEWS[OPEN_VIEW - 1].state,
	}));
	let views = $state.raw(VIEWS);
	// The open tab: 0 is Everyone, a saved view is its index + 1.
	let open = $state(OPEN_VIEW);
	// A view just saved opens for naming in its tab.
	let nameNext = $state<number | null>(null);
	const show = (state: View['state']) =>
		table.setState((old) => ({
			...old,
			...state,
			pagination: { ...old.pagination, pageIndex: 0 },
		}));
	const pick = (tab: number) => {
		const state = tab === 0 ? EVERYONE : views[tab - 1]?.state;
		if (!state) return;
		show(state);
		open = tab;
	};
	const save = () => {
		const { columnFilters, sorting, columnVisibility, globalFilter } = table.getState();
		const id = views.reduce((max, v) => Math.max(max, v.id), 0) + 1;
		const at = views.length + 1;
		views = [
			...views,
			{
				id,
				name: `View ${views.length + 1}`,
				state: { columnFilters, sorting, columnVisibility, globalFilter },
			},
		];
		open = at;
		nameNext = at;
	};
	const remove = (at: number) => {
		const view = views[at];
		if (!view) return;
		views = views.filter((_, i) => i !== at);
		show(EVERYONE);
		open = 0;
		// Its way back: the view returns to its place, open.
		showUndoToast(`Deleted ${view.name}`, () => {
			views = [...views.slice(0, at), view, ...views.slice(at)];
			show(view.state);
			open = at + 1;
		});
	};
	// Save view shows once the table differs from the open view: before
	// that there is nothing new to save.
	const changed = $derived.by(() => {
		const openState = open === 0 ? EVERYONE : views[open - 1]?.state;
		const now = table.getState();
		return (
			!openState ||
			viewKey({
				columnFilters: now.columnFilters,
				sorting: now.sorting,
				columnVisibility: now.columnVisibility,
				globalFilter: now.globalFilter,
			}) !== viewKey(openState)
		);
	});
	const ready = useFontsReady();
	const move = (from: number, to: number) => {
		const next = [...views];
		const [moved] = next.splice(from - 1, 1);
		next.splice(to - 1, 0, moved);
		views = next;
		// The open view stays open wherever it lands.
		const cur = open;
		open =
			cur === from
				? to
				: cur > Math.min(from, to) && cur <= Math.max(from, to)
					? cur + (from < to ? -1 : 1)
					: cur;
	};
</script>

<div class="flex w-full flex-col gap-2">
	<div class="mb-1 flex flex-wrap items-center gap-1">
		<DataTableTitle as="h3" {table} class="font-heading-display">People</DataTableTitle>
		<span class="ml-auto"></span>
		<DataTableFilters {table} />
	</div>
	<!-- The views as subtle tabs: one gliding hover, the open view's pill.
	     Click the open tab to rename it (its × deletes it), drag a tab or
	     press Alt + ← / → to move it. Everyone alone needs no tabs. -->
	{#if views.length > 0}
		<ViewTabs
			first="Everyone"
			{views}
			selected={open}
			onSelect={pick}
			onRename={(at, name) => (views = views.map((v, i) => (i === at ? { ...v, name } : v)))}
			onDelete={remove}
			onMove={move}
			nameRequest={nameNext}
			onNameRequested={() => (nameNext = null)}
		/>
	{/if}
	<!-- Save view after the chips' + Add filter, with the first filter. -->
	<DataTableFilterChips {table}>
		{#if changed}
			<Button variant="ghost" onclick={save}>Save view</Button>
		{/if}
	</DataTableFilterChips>
	<DataTable {table} loading={!ready()} loadingRows={3} />
</div>
