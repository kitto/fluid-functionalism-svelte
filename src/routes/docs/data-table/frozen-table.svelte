<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ 6c7bfa59 (FrozenTable) -->
<script lang="ts">
	import type { Row } from '@tanstack/table-core';
	import { animate } from 'motion';
	import {
		useDataTable,
		DataTable,
		DataTableTitle,
		selectColumn,
		rowActionsColumn,
		renderSnippet,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { useFontsReady } from '#lib/docs/use-fonts-ready.svelte.js';
	import { useLoop, usePlayback } from '#lib/docs/hero-shared.svelte.js';
	import { badgeCell } from './cells.svelte';
	import { sortHeader } from './columns.js';
	import { ACCOUNTS, PLAN_COLOR, euros, shortDay, type Account } from './demo-data.js';

	const accountColumns: ColumnDef<Account>[] = [
		selectColumn<Account>(),
		{ accessorKey: 'company', header: sortHeader('Company'), enableHiding: false },
		// A floor per column (min-w): short of room a column gives up width
		// down to its header's, and these would cut their text before the table
		// scrolled.
		{
			accessorKey: 'contact',
			header: 'Contact',
			meta: { className: 'whitespace-nowrap min-w-28' },
		},
		{ accessorKey: 'email', header: 'Email', meta: { className: 'whitespace-nowrap min-w-44' } },
		{
			accessorKey: 'plan',
			header: sortHeader('Plan'),
			cell: ({ row }) =>
				renderSnippet(badgeCell, { text: row.original.plan, color: PLAN_COLOR[row.original.plan] }),
		},
		{ accessorKey: 'seats', header: sortHeader('Seats'), meta: { className: 'tabular-nums' } },
		{
			accessorKey: 'mrr',
			header: sortHeader('MRR'),
			cell: ({ row }) => euros(row.original.mrr),
			meta: { label: 'MRR', className: 'tabular-nums whitespace-nowrap min-w-20' },
		},
		{
			accessorKey: 'renewal',
			header: sortHeader('Renews'),
			cell: ({ row }) => shortDay(row.original.renewal),
			meta: { label: 'Renews', className: 'tabular-nums whitespace-nowrap' },
		},
		{
			accessorKey: 'country',
			header: 'Country',
			meta: { className: 'whitespace-nowrap min-w-24' },
		},
		{ accessorKey: 'owner', header: 'Owner', meta: { className: 'whitespace-nowrap' } },
		rowActionsColumn<Account>(rowMenu),
	];

	const table = useDataTable(() => ({
		data: ACCOUNTS,
		columns: accountColumns,
		getRowId: (a) => a.id,
	}));
	const ready = useFontsReady();
	// The section opens a little way into its scroll: the frozen edges'
	// hairlines and both fades only show while content passes under them.
	// (Where motion is reduced, this is where it stays.)
	const { rootRef, playing, bind } = usePlayback({ stopOnUse: true });
	const viewport = () =>
		rootRef.current?.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
	$effect(() => {
		if (!ready()) return;
		const frame = requestAnimationFrame(() => {
			const box = viewport();
			if (box && box.scrollLeft === 0) box.scrollLeft = 96;
		});
		return () => cancelAnimationFrame(frame);
	});
	// Left alone, the section plays itself: the table slides to its far
	// side and back, under the frozen columns. A visitor's pointer inside
	// stops it where it is.
	const on = $derived(playing() && ready());
	let slide: { stop: () => void } | null = null;
	const slideTo = (side: 'end' | 'start') => {
		const box = viewport();
		if (!box) return;
		slide?.stop();
		slide = animate(box.scrollLeft, side === 'end' ? box.scrollWidth - box.clientWidth : 0, {
			duration: 2.6,
			ease: 'easeInOut',
			onUpdate: (x) => {
				box.scrollLeft = x;
			},
		});
	};
	const steps = [
		{ ms: 3500, run: () => slideTo('end') },
		{ ms: 3500, run: () => slideTo('start') },
	];
	useLoop(
		() => on,
		() => steps,
		() => slide?.stop(),
	);
</script>

{#snippet rowMenu(row: Row<Account>)}
	<MenuItem
		index={0}
		label="Copy email"
		onSelect={() => navigator.clipboard?.writeText(row.original.email)}
	/>
	<MenuItem
		index={1}
		label="Copy company"
		onSelect={() => navigator.clipboard?.writeText(row.original.company)}
	/>
{/snippet}

<div bind:this={rootRef.current} class="flex w-full flex-col gap-2" {...bind}>
	<DataTableTitle as="h3" {table} class="mb-1 font-heading-display">Accounts</DataTableTitle>
	<DataTable {table} resizeColumns loading={!ready()} loadingRows={6} />
</div>
