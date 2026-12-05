<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ 033f95e7 (ChangelogTable) -->
<script lang="ts">
	import { animate } from 'motion';
	import {
		useDataTable,
		DataTable,
		DataTableTitle,
		renderSnippet,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import { useFontsReady } from '#lib/docs/use-fonts-ready.svelte.js';
	import { useLoop, usePlayback, useScriptCursor } from '#lib/docs/hero-shared.svelte.js';
	import CursorLayer from './cursor-layer.svelte';
	import { GLIDE, useHoldHeight } from './scripted.svelte.js';
	import { badgeCell } from './cells.svelte';
	import { sortHeader } from './columns.js';
	import { ENTRIES, KIND_COLOR, SUMMARY_DRAG, shortDay, type Entry } from './demo-data.js';

	const entryColumns: ColumnDef<Entry>[] = [
		{
			accessorKey: 'kind',
			header: 'Kind',
			cell: ({ row }) =>
				renderSnippet(badgeCell, { text: row.original.kind, color: KIND_COLOR[row.original.kind] }),
		},
		{ accessorKey: 'title', header: 'Title', meta: { className: 'whitespace-nowrap' } },
		{
			accessorKey: 'summary',
			header: 'Summary',
			// Runs onto as many lines as it needs; the row grows with it.
			meta: { lines: 'wrap', className: 'w-full min-w-64' },
		},
		{
			accessorKey: 'date',
			header: sortHeader('Date'),
			cell: ({ row }) => shortDay(row.original.date),
			meta: { className: 'tabular-nums whitespace-nowrap' },
		},
	];

	const table = useDataTable(() => ({
		data: ENTRIES,
		columns: entryColumns,
		getRowId: (e) => e.id,
	}));
	const ready = useFontsReady();
	// Left alone, the section plays itself: a cursor drags Summary's edge
	// in, the text takes more lines, then drags it back out. The demo keeps
	// its tallest height, so the page below it stays put.
	const { rootRef, playing, bind } = usePlayback({ stopOnUse: true });
	const on = $derived(playing() && ready());
	const cursor = useScriptCursor(rootRef, () => on);
	useHoldHeight(rootRef);
	const edge = 'thead th[data-column-id=summary] [data-resize-handle]';
	// The script sets the width itself as its cursor carries the edge. A
	// real resize listens to the mouse on the whole document, where the
	// visitor's own would be heard too and take the column with it.
	let drag: { stop: () => void } | null = null;
	// Summary's size as the table first fitted it, to end each loop on.
	let fitted: number | undefined;
	const grab = () => {
		const handle = rootRef.current?.querySelector<HTMLElement>(edge);
		const th = handle?.closest('th');
		if (!handle || !th || drag) return;
		if (fitted === undefined) fitted = table.getState().columnSizing.summary;
		// From the width it shows: it takes the room left over, wider than
		// the size it holds.
		const from = th.getBoundingClientRect().width;
		const startX = cursor.x.get();
		handle.setAttribute('data-resizing', '');
		animate(cursor.scale, 0.8, { duration: 0.1 });
		const off = cursor.x.on('change', (x) =>
			table.setColumnSizing((old) => ({ ...old, summary: Math.round(from + x - startX) })),
		);
		drag = {
			stop: () => {
				off();
				handle.removeAttribute('data-resizing');
				animate(cursor.scale, 1, { duration: 0.1 });
			},
		};
	};
	const drop = (rest = false) => {
		if (!drag) return;
		drag.stop();
		drag = null;
		// Back where it began (or a visitor took over): the fitted size again.
		const size = fitted;
		if (rest && size !== undefined) table.setColumnSizing((old) => ({ ...old, summary: size }));
	};
	const dragBy = (by: number, holdMs: number, rest: boolean) => [
		{ ms: GLIDE + 450, run: () => cursor.goto(edge) },
		{ ms: 250, run: grab },
		{ ms: GLIDE + 350, run: () => cursor.goto(edge, 0, { x: by }) },
		{ ms: holdMs, run: () => drop(rest) },
	];
	const steps = [...dragBy(-SUMMARY_DRAG, 1800, false), ...dragBy(SUMMARY_DRAG, 2200, true)];
	useLoop(
		() => on,
		() => steps,
		() => drop(),
	);
</script>

<div bind:this={rootRef.current} class="flex w-full flex-col gap-2" {...bind}>
	<CursorLayer {rootRef} {cursor} playing={on} />
	<DataTableTitle as="h3" {table} class="mb-1 font-heading-display">Changelog</DataTableTitle>
	<DataTable {table} resizeColumns loading={!ready()} loadingRows={5} />
</div>
