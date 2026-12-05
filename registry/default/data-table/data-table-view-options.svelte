<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (DataTableViewOptions) -->
<script lang="ts" module>
	import type { Table as TanStackTable } from '@tanstack/table-core';
	import type { SizeVariant } from '#lib/size-context/index.js';

	export interface DataTableViewOptionsProps<TData> {
		table: TanStackTable<TData>;
		/** The icon button's accessible name, tooltip, and menu title.
		 *  @default "Columns" */
		label?: string;
		size?: SizeVariant;
		class?: string;
	}
</script>

<script lang="ts" generics="TData">
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { reorderGroup } from '#lib/motion/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import {
		DropdownContent,
		DropdownLabel,
		DropdownMenu,
		DropdownSeparator,
		DropdownTrigger,
	} from '#lib/components/ui/dropdown/index.js';
	import {
		drawnOrderOf,
		linesOf,
		reorderColumns,
		type DataTableExtras,
	} from './data-table.svelte.js';
	import ColumnMenuRow from './column-menu-row.svelte';

	/** A menu that shows and hides columns. Lists every column that has an
	 *  accessor and doesn't set `enableHiding: false`. */
	let {
		table,
		label = 'Columns',
		size,
		class: className,
	}: DataTableViewOptionsProps<TData> = $props();
	const icons = useIcons();
	const Sliders = $derived(icons['sliders-horizontal']);
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	// In the table's display order, so the list reads like the header row.
	const columns = $derived.by(() => {
		const order = drawnOrderOf(table);
		return table
			.getAllLeafColumns()
			.filter((column) => column.accessorFn !== undefined && column.getCanHide())
			.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
	});
	// While a row is dragged, the order lives here and the menu alone
	// re-renders as rows swap; the table takes the new order once, on
	// release (re-laying the whole table on every swap made the drag lag).
	let dragOrder = $state<string[] | null>(null);
	let listRef = $state<HTMLDivElement | null>(null);
	let dragOrderRef: string[] | null = null;
	const listed = $derived(
		dragOrder ? dragOrder.flatMap((id) => columns.filter((c) => c.id === id)) : columns,
	);
	const commitDrag = () => {
		const ids = dragOrderRef;
		dragOrderRef = null;
		dragOrder = null;
		if (ids) reorderColumns(table, ids);
	};
	// Text columns (a `meta.lines` of their own) can be wrapped from here.
	// Hidden ones count too: the switch stays put while columns come and go,
	// so the rows under it never shift under their selection fills.
	const textColumns = $derived(
		columns.filter((column) => column.columnDef.meta?.lines !== undefined),
	);
	const checked = $derived(listed.flatMap((column, i) => (column.getIsVisible() ? [i] : [])));
	// One switch wraps every text column, or hands each its own lines back
	// (a column that wraps on its own drops to one line).
	const setLines = $derived((table as Partial<DataTableExtras>).setColumnLines);
	const wrapped = $derived(
		textColumns.length > 0 && textColumns.every((column) => linesOf(table, column) === 'wrap'),
	);
	const toggleWrap = () => {
		if (!setLines) return;
		// Svelte: read once, as upstream's render value; `wrapped` follows each change in the loop.
		const unwrap = wrapped;
		for (const column of textColumns) {
			const own = column.columnDef.meta?.lines;
			if (unwrap) setLines(column.id, own === 'wrap' ? 1 : undefined);
			else setLines(column.id, 'wrap');
		}
	};

	// Closed while the menu is open, as upstream: there the menu's portalled
	// pointer events reached the tooltip's wrapper through React's tree.
	let open = $state(false);

	// Rows sit in the table's column order and reorder it: drag a row by its
	// grip (or Alt + ↑ / ↓ on a focused row) and the table's columns follow,
	// live.
	const reorder = reorderGroup<string>(() => ({
		axis: 'y',
		values: listed.map((column) => column.id),
		onReorder: (ids) => {
			dragOrderRef = ids;
			dragOrder = ids;
		},
	}));
</script>

<!-- The tooltip's trigger is a wrapper, not the button, so the button stays
     the menu's own trigger in either primitive; hover and focus reach the
     wrapper from it. -->
<Tooltip content={label} forceOpen={open ? false : undefined}>
	{#snippet children(props)}
		<span {...props} class={cn('inline-flex', className)}>
			<DropdownMenu {size} {open} onOpenChange={(next) => (open = next)}>
				<DropdownTrigger>
					{#snippet render(trigger)}
						<Button
							{...trigger}
							variant="ghost"
							size={compact ? 'icon-compact' : 'icon'}
							aria-label={label}
						>
							<Sliders />
						</Button>
					{/snippet}
				</DropdownTrigger>
				<DropdownContent align="end" checkedIndices={checked}>
					{#if setLines && textColumns.length > 0}
						<!-- A setting for the whole table, so it leads the menu. -->
						<Switch
							label="Wrap text"
							checked={wrapped}
							onToggle={toggleWrap}
							class="w-full flex-row-reverse justify-between px-2"
						/>
						<DropdownSeparator />
					{/if}
					<DropdownLabel>{label}</DropdownLabel>
					<!-- A real box (not `contents`), so it can bound the drag. -->
					<div bind:this={listRef} {@attach reorder.attach} class="flex flex-col">
						{#each listed as column, i (column.id)}
							<ColumnMenuRow
								{column}
								index={i}
								bounds={() => listRef}
								{reorder}
								onDragEnd={commitDrag}
								onToggle={() => {
									(table as Partial<DataTableExtras>).captureLayout?.();
									column.toggleVisibility();
								}}
								onMove={(delta) => {
									const ids = columns.map((c) => c.id);
									const to = i + delta;
									if (to < 0 || to >= ids.length) return;
									[ids[i], ids[to]] = [ids[to], ids[i]];
									reorderColumns(table, ids);
								}}
							/>
						{/each}
					</div>
				</DropdownContent>
			</DropdownMenu>
		</span>
	{/snippet}
</Tooltip>
