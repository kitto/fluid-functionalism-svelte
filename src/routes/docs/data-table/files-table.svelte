<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ d26eb157 (FilesTable) -->
<script lang="ts">
	import {
		useDataTable,
		DataTable,
		DataTableSearch,
		DataTableTitle,
		selectColumn,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import {
		clickStep,
		useLoop,
		usePlayback,
		useScriptCursor,
	} from '#lib/docs/hero-shared.svelte.js';
	import CursorLayer from './cursor-layer.svelte';
	import { useHoldHeight } from './scripted.svelte.js';
	import { sortHeader } from './columns.js';
	import { FILES, formatSize, shortDay, totalSize, type FileRow } from './demo-data.js';

	const fileColumns: ColumnDef<FileRow>[] = [
		selectColumn<FileRow>(),
		{
			accessorKey: 'name',
			header: sortHeader('Name'),
			meta: { className: 'w-full' },
		},
		{ accessorKey: 'kind', header: 'Kind' },
		{
			id: 'size',
			accessorFn: totalSize,
			header: sortHeader('Size'),
			cell: ({ getValue }) => formatSize(getValue<number>()),
			meta: { label: 'Size', className: 'tabular-nums whitespace-nowrap' },
		},
		{
			accessorKey: 'modified',
			header: sortHeader('Modified'),
			cell: ({ row }) => shortDay(row.original.modified),
			meta: { className: 'tabular-nums whitespace-nowrap' },
		},
	];

	const table = useDataTable(() => ({
		data: FILES,
		columns: fileColumns,
		getRowId: (f) => f.id,
		getSubRows: (f) => f.children,
		// Two levels open, so the indent and the guides show.
		initialState: { expanded: { brand: true, 'brand/type': true } },
	}));
	// Left alone, the section plays itself: a cursor closes the Type folder,
	// then opens it again. The demo keeps its open height meanwhile, so the
	// page below it stays put.
	const { rootRef, playing, bind } = usePlayback({ stopOnUse: true });
	const cursor = useScriptCursor(rootRef, playing);
	useHoldHeight(rootRef);
	const toggle = 'tbody tr[data-row-id="brand/type"] button[aria-expanded]';
	const press = () => rootRef.current?.querySelector<HTMLElement>(toggle)?.click();
	const steps = [
		...clickStep(cursor, toggle, 0, press, 1800),
		...clickStep(cursor, toggle, 0, press, 2200),
	];
	useLoop(playing, () => steps);
</script>

<div bind:this={rootRef.current} class="flex w-full flex-col gap-2" {...bind}>
	<CursorLayer {rootRef} {cursor} playing={playing()} />
	<div class="mb-1 flex flex-wrap items-center gap-1">
		<DataTableTitle as="h3" {table} class="font-heading-display">Files</DataTableTitle>
		<span class="ml-auto"></span>
		<DataTableSearch {table} column="name" placeholder="Search files…" />
	</div>
	<DataTable {table} />
</div>
