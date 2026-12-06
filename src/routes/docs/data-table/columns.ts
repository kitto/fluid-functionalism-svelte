// Ported from mickadesign/fluid-functionalism app/docs/data-table/demo-data.tsx @ 033f95e7 (sortOnlyColumns)
import {
	DataTableColumnHeader,
	renderComponent,
	type ColumnDef,
} from '#lib/components/ui/data-table/index.js';
import { currency, type Payment } from './demo-data.js';

/** A sortable header: DataTableColumnHeader with its title. */
export const sortHeader =
	(title: string) =>
	({ column }: { column: any }) =>
		renderComponent(DataTableColumnHeader, { column, title });

export const sortOnlyColumns: ColumnDef<Payment>[] = [
	{
		accessorKey: 'email',
		header: sortHeader('Email'),
	},
	{
		accessorKey: 'status',
		header: sortHeader('Status'),
		cell: ({ row }) => row.original.status[0].toUpperCase() + row.original.status.slice(1),
	},
	{
		accessorKey: 'amount',
		header: sortHeader('Amount'),
		cell: ({ row }) => currency.format(row.original.amount),
	},
];
