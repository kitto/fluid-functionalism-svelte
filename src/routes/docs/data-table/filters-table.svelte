<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ 033f95e7 (FiltersTable) -->
<script lang="ts">
	import {
		useDataTable,
		DataTable,
		DataTableFilters,
		DataTableFilterChips,
		DataTableTitle,
		renderSnippet,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import { useFiltersPreference } from '#lib/docs/filters-preference.svelte.js';
	import { useFontsReady } from '#lib/docs/use-fonts-ready.svelte.js';
	import { badgeCell } from './cells.svelte';
	import { sortHeader } from './columns.js';
	import {
		INVOICES,
		INVOICE_COLOR,
		badgeOptions,
		euros,
		shortDay,
		type Invoice,
	} from './demo-data.js';

	const invoiceColumns: ColumnDef<Invoice>[] = [
		{
			accessorKey: 'id',
			header: 'Invoice',
			meta: { className: 'tabular-nums whitespace-nowrap', filter: false },
		},
		{
			accessorKey: 'customer',
			header: sortHeader('Customer'),
			// Text: contains, is, starts with…
			meta: { filter: 'text' },
		},
		{
			accessorKey: 'status',
			header: sortHeader('Status'),
			cell: ({ row }) =>
				renderSnippet(badgeCell, {
					text: row.original.status,
					color: INVOICE_COLOR[row.original.status],
				}),
			// A few values: pick any of them, each with its badge's dot.
			meta: { filter: { type: 'options', options: badgeOptions(INVOICE_COLOR) } },
		},
		{
			accessorKey: 'amount',
			header: sortHeader('Amount'),
			cell: ({ row }) => euros(row.original.amount),
			// A number: a least, a most, or both.
			meta: { className: 'tabular-nums whitespace-nowrap', filter: 'number' },
		},
		{
			accessorKey: 'due',
			header: sortHeader('Due'),
			cell: ({ row }) => shortDay(row.original.due),
			// A day: between two, before one, or after one. The last column
			// takes the room left over, so Customer is as wide as its names.
			meta: { className: 'tabular-nums whitespace-nowrap w-full', filter: 'date' },
		},
	];

	// The chips row, shown or hidden as the reader last left it.
	const filtersPreference = useFiltersPreference(false, () => table);
	const table = useDataTable(() => ({
		...filtersPreference,
		data: INVOICES,
		columns: invoiceColumns,
		getRowId: (i) => i.id,
		// The section opens filtered: two chips set, one of each kind.
		initialState: {
			columnFilters: [
				{ id: 'status', value: { kind: 'options', values: ['Open', 'Overdue'] } },
				{ id: 'amount', value: { kind: 'number', min: 500 } },
			],
		},
	}));
	const ready = useFontsReady();
</script>

<div class="flex w-full flex-col gap-2">
	<div class="mb-1 flex flex-wrap items-center gap-1">
		<DataTableTitle as="h3" {table} class="font-heading-display">Invoices</DataTableTitle>
		<DataTableFilters {table} class="ml-auto" />
	</div>
	<DataTableFilterChips {table} />
	<DataTable {table} loading={!ready()} loadingRows={5} empty={{ title: 'No invoices match' }} />
</div>
