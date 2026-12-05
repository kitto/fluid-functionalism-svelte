<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (DataTablePreview) -->
<script lang="ts" module>
	import { Badge } from '#lib/components/ui/badge/index.js';
	import {
		useDataTable,
		DataTable,
		DataTableColumnHeader,
		DataTableSearch,
		DataTableViewOptions,
		DataTablePagination,
		renderComponent,
		renderSnippet,
		selectColumn,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import { TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import {
		buildRows,
		formatDay,
		PRIMITIVE_COLOR,
		type ComponentRow,
	} from '#lib/docs/playgrounds/data-table-rows.js';

	// Svelte: DataTableColumnHeader is generic, and renderComponent reads its props as
	// `Column<unknown>`, which a typed column does not fit.
	const sortHeader =
		(title: string) =>


		({ column }: { column: any }) =>
			renderComponent(DataTableColumnHeader, { column, title });

	// The library listing itself, as on the DataTable docs page: newest first,
	// with search, the columns menu, selection, and pages.
	const DATA_TABLE_COLUMNS: ColumnDef<ComponentRow>[] = [
		selectColumn<ComponentRow>(),
		{
			accessorKey: 'name',
			header: sortHeader('Component'),
			meta: { label: 'Component' },
			enableHiding: false,
		},
		{
			accessorKey: 'primitives',
			header: sortHeader('Primitives'),
			cell: ({ row }) => renderSnippet(primitivesCell, row.original.primitives),
			meta: { label: 'Primitives' },
		},
		{
			accessorKey: 'props',
			header: sortHeader('Props'),
			meta: { label: 'Props', className: 'tabular-nums' },
		},
		{
			accessorKey: 'added',
			header: sortHeader('Added'),
			cell: ({ row }) => formatDay(row.original.added),
			meta: { label: 'Added', className: 'tabular-nums whitespace-nowrap w-full' },
		},
	];
</script>

<script lang="ts">
	const data = buildRows();
	const table = useDataTable(() => ({
		data,
		columns: DATA_TABLE_COLUMNS,
		pageSize: 8,
		getRowId: (row) => row.slug,
		initialState: { sorting: [{ id: 'added', desc: true }] },
	}));
</script>

{#snippet primitivesCell(primitives: ComponentRow['primitives'])}
	<span class="flex h-[1lh] items-center">
		<Badge variant="ghost" color={PRIMITIVE_COLOR[primitives]}>
			{primitives}
		</Badge>
	</span>
{/snippet}

<div class="flex w-full max-w-[640px] flex-col gap-3">
	<div class="flex items-center gap-2">
		<TooltipGroup>
			<DataTableSearch {table} column="name" placeholder="Search components…" />
			<DataTableViewOptions {table} class="ml-auto" />
		</TooltipGroup>
	</div>
	<DataTable
		{table}
		reorderColumns
		empty={{ title: 'No components match', description: 'Try a name like Dialog or Tabs.' }}
	/>
	<DataTablePagination {table} pageSizes={[8, 16, 32]} />
</div>
