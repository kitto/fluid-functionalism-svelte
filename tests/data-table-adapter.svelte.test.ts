// Ours: createSvelteTable (registry/default/data-table/create-table.svelte.ts), the adapter in
// place of useReactTable. A table with no change handlers of its own must still take every
// setter through TanStack's default updaters, as useReactTable's does.
import { expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { useDataTable } from '../registry/default/data-table/data-table.svelte.js';

it("routes the setters through the features' default updaters", () => {
	const cleanup = $effect.root(() => {
		const table = useDataTable(() => ({
			data: [{ a: 2 }, { a: 1 }, { a: 3 }],
			columns: [{ accessorKey: 'a' }],
		}));
		expect(typeof table.options.onSortingChange).toBe('function');

		table.setSorting([{ id: 'a', desc: false }]);
		flushSync();
		expect(table.getState().sorting).toEqual([{ id: 'a', desc: false }]);
		expect(table.getRowModel().rows.map((r) => r.original.a)).toEqual([1, 2, 3]);

		table.toggleAllRowsSelected(true);
		expect(Object.keys(table.getState().rowSelection)).toHaveLength(3);

		table.setPageSize(2);
		table.nextPage();
		expect(table.getState().pagination).toEqual({ pageIndex: 1, pageSize: 2 });

		table.setGlobalFilter('3');
		flushSync();
		expect(table.getFilteredRowModel().rows.map((r) => r.original.a)).toEqual([3]);
	});
	cleanup();
});
