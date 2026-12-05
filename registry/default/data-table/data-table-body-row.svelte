<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (DataTableBodyRow, DataTableRowCells, RowTooltips) -->
<script lang="ts" module>
	import type { Row, Table as TanStackTable } from '@tanstack/table-core';
	import type { PinInfo, ShapeVariantKey } from './data-table.svelte.js';

	export interface DataTableBodyRowProps<TData> {
		table: TanStackTable<TData>;
		row: Row<TData>;
		i: number;
		selected: boolean;
		/** The pinned columns, by id. Stable until a pin or its width changes. */
		pins: Record<string, PinInfo>;
		/** Its right-click menu is open: it stays lit while the pointer is on
		 *  the menu. */
		menuOpen: boolean;
		expanded: boolean;
		/** The next row is a sub-row: an open group reads as one block, with no
		 *  rule under its parent or between its sub-rows (the last keeps its
		 *  rule, closing the group). */
		grouped: boolean;
		/** The column that carries the chevron and the indent, with sub-rows. */
		expanderId: string | undefined;
		onToggleExpand: (row: Row<unknown>) => void;
		onRowClick?: (row: Row<TData>) => void;
		rowsFocusable: boolean;
		editable: boolean;
		sized: boolean;
		alignTop: boolean;
		swapping: boolean;
		compact: boolean;
		shapeVariant: ShapeVariantKey;
	}
</script>

<script lang="ts" generics="TData">
	import { cn } from '#lib/utils.js';
	import { TableCell, TableRow } from '#lib/components/ui/table/index.js';
	import { TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import FlexRender from './flex-render.svelte';
	import PinLayers from './pin-layers.svelte';
	import SubRowGuides from './sub-row-guides.svelte';
	import ExpandToggle from './expand-toggle.svelte';
	import CellSkeleton from './cell-skeleton.svelte';
	import EditableCell from './editable-cell.svelte';
	import {
		CONTROL,
		LEADING_COLUMNS,
		MENU_ROW,
		editorType,
		linesOf,
		pinProps,
		pressCellEditor,
		textCell,
	} from './data-table.svelte.js';

	/** One body row. Svelte redraws only what each cell reads, so a change to the table's
	 *  state reaches the cells that show it, not every row. */
	let {
		table,
		row,
		i,
		selected,
		pins,
		menuOpen,
		expanded,
		grouped,
		expanderId,
		onToggleExpand,
		onRowClick,
		rowsFocusable,
		editable,
		sized,
		alignTop,
		swapping,
		compact,
		shapeVariant,
	}: DataTableBodyRowProps<TData> = $props();

	// The rule under a row that opens or closes its group switches in the
	// frame the sub-rows come and go: its usual 80ms fade (there for the
	// gliding highlight) left a line fading across the opening group.
	// Svelte: a pre effect, before the DOM is updated, for upstream's insertion effect.
	let rowRef = $state<HTMLTableRowElement | null>(null);
	$effect.pre(() => {
		void grouped;
		const tr = rowRef;
		if (!tr) return;
		tr.setAttribute('data-snap-rule', '');
		const frame = requestAnimationFrame(() => tr.removeAttribute('data-snap-rule'));
		return () => cancelAnimationFrame(frame);
	});

	const cells = $derived(row.getVisibleCells());
	/** A row with a handle and a box shares one tooltip bubble between them:
	 *  it glides from one to the other instead of closing and opening again. */
	const tooltipsShared = $derived(
		LEADING_COLUMNS.every((id) => cells.some((cell) => cell.column.id === id)),
	);
	// The page's first row (its date editor carries the label's sizer).
	const lead = $derived(i === 0);
	// The skeleton bars' widths cycle by row; only read while they show.
	const skeletonRow = $derived(swapping ? i : 0);
</script>

{#snippet rowCells()}
	{#each cells as cell, c (cell.column.id)}
		{@const meta = cell.column.columnDef.meta}
		{@const lines = linesOf(table, cell.column)}
		{@const editor = editable ? meta?.editor : undefined}
		{@const pin = pins[cell.column.id]}
		{@const pinned = pinProps(pin)}
		{@const truncated = lines === 1 || (sized && lines === undefined)}
		{#snippet rendered()}
			{#if editor}
				<EditableCell
					{editor}
					row={row as Row<unknown>}
					columnId={cell.column.id}
					label={meta?.label ??
						(typeof cell.column.columnDef.header === 'string'
							? cell.column.columnDef.header
							: cell.column.id)}
					{lines}
					value={cell.getValue()}
					{lead}
					display={typeof editor === 'object' && editor.type === 'select'
						? { content: cell.column.columnDef.cell, context: cell.getContext() }
						: undefined}
				/>
			{:else}
				<FlexRender content={cell.column.columnDef.cell} context={cell.getContext()} />
			{/if}
		{/snippet}
		{#snippet fitted()}
			<!-- line-clamp needs a block of its own; a cell isn't one. -->
			{#if lines === 2}
				<div class="line-clamp-2 [overflow-wrap:anywhere]">{@render rendered()}</div>
			{:else}
				{@render rendered()}
			{/if}
		{/snippet}
		{#snippet content()}
			<!-- With sub-rows, the first data column leads with the chevron (or
			     its width, so every row's text lines up, sub-rows included). -->
			{#if cell.column.id === expanderId}
				<!-- Rows that read from the top put the chevron on the first
				     line (where the guides under it start from), not the middle
				     of the cell's content: beside a field taller than a line, the
				     middle sat it 10px under the name. -->
				<span class={cn('flex min-w-0 gap-1', alignTop ? 'items-start' : 'items-center')}>
					{#if row.getCanExpand()}
						<span class={cn('flex shrink-0 items-center', alignTop && 'h-[1lh]')}>
							<ExpandToggle
								{expanded}
								count={row.subRows.length}
								sharp={shapeVariant === 'sharp'}
								onToggle={() => onToggleExpand(row as Row<unknown>)}
							/>
						</span>
					{:else}
						<span aria-hidden="true" class={cn('w-6 shrink-0', alignTop ? 'h-[1lh]' : 'h-6')}
						></span>
					{/if}
					<span
						class={cn(
							'min-w-0 flex-1',
							// An editor cuts its own text short, and its raised field
							// must reach past this box.
							!editor && truncated && 'truncate',
						)}
					>
						{@render fitted()}
					</span>
				</span>
			{:else}
				{@render fitted()}
			{/if}
		{/snippet}
		<TableCell
			data-column-id={cell.column.id}
			class={cn(
				// Content reads at full strength, above the muted
				// headers.
				'text-foreground',
				// Anchors the skeleton that fades over it on landing, and
				// the sub-row guides.
				(swapping || cell.column.id === expanderId) && 'relative',
				pinned.className,
				// The strip over its bottom border takes the row's fill.
				// An outer cell's fill rounds, so there the strip stays the
				// page color, except inside a run of selected rows: with
				// another selected row under it the fill runs straight on,
				// and a page-colored strip drew a line between the two.
				// The handles' and the boxes' cells take no strip at all:
				// their fills reach over the border themselves (`tall`
				// below), and a tinted strip under a fill drew the tint
				// twice, as a line between rows.
				alignTop && 'align-top',
				// A narrowed column cuts its text short instead of
				// wrapping it onto a second line.
				truncated && 'truncate',
				// Pinned, the handles' and the boxes' cells let their fills
				// reach over their bottom border (they have no text to cut).
				// Both, whichever comes first: clipped, the first one's
				// rounded fill sat inside the row's own and showed a second,
				// tighter corner.
				pin && LEADING_COLUMNS.includes(cell.column.id) && 'overflow-visible',
				// Long unbroken text (a URL) breaks anywhere rather
				// than running out of its column.
				lines === 'wrap' && 'whitespace-normal [overflow-wrap:anywhere]',
				// max-w-0 keeps long text from setting the column's
				// width, so it fits the room the column is given.
				lines !== undefined && 'max-w-0',
				// An editor raised past the column shows over its neighbors.
				'has-[[data-cell-expanded]]:overflow-visible',
				// The whole cell is the editor's: a row grown by a
				// wrapped neighbor leaves room under the field, and a
				// press there edits too (see pressCellEditor).
				editor && (editorType(editor) === 'text' ? 'cursor-text' : 'cursor-pointer'),
				meta?.className,
			)}
			onclick={editor ? pressCellEditor : undefined}
			style={pinned.style}
		>
			{#if pin}
				<!-- The cell's own surface while frozen over content. The
				     row's fills (hover, selection) are drawn over the frozen
				     columns as a whole: see the overlay in DataTable. -->
				<PinLayers {pin} />
			{/if}
			{#if cell.column.id === expanderId}
				<SubRowGuides row={row as Row<unknown>} {expanded} {grouped} {alignTop} />
			{/if}
			{#if swapping}
				<!-- The hand-over: a skeleton over the cell's content box,
				     shown at once (its delayed reveal and pulse turned
				     off, since this row is new) and fading out as the
				     content fades in under it, so the cell is never empty
				     and the content keeps its real layout the whole time. -->
				<span
					aria-hidden="true"
					class="pointer-events-none absolute inset-0 animate-[reveal-out_120ms_ease-in_forwards] [&_[data-slot=skeleton]]:animate-none"
					style="padding: inherit"
				>
					<CellSkeleton
						columnId={cell.column.id}
						row={skeletonRow}
						col={c}
						shape={shapeVariant}
						{compact}
					/>
				</span>
			{/if}
			{#if textCell(cell.column.id) && !editor}
				<!-- Text sits in a block that carries the cell's fitting
				     (a block child escapes the cell's own ellipsis), so
				     it can fade in on landing. Clipped sideways only, so
				     a 24px badge still overhangs its 20px line. -->
				<span
					class={cn(
						'block',
						truncated && 'overflow-x-clip text-ellipsis whitespace-nowrap',
						lines === 'wrap' && 'whitespace-normal [overflow-wrap:anywhere]',
						// 160ms in, the moderate tier (CSS can't take the
						// spring token).
						swapping && 'animate-[reveal-preset_160ms_ease-out_both]',
					)}
				>
					{@render content()}
				</span>
			{:else}
				{@render content()}
			{/if}
		</TableCell>
	{/each}
{/snippet}

<TableRow
	bind:ref={rowRef}
	data-row-id={row.id}
	index={i}
	data-state={selected ? 'selected' : undefined}
	onclick={onRowClick
		? (e: MouseEvent) => {
				// Only clicks on the row itself count, and not those on a
				// control in it.
				const target = e.target as Element;
				if (!(e.currentTarget as Element).contains(target)) return;
				if (target.closest(CONTROL)) return;
				onRowClick(row);
			}
		: undefined}
	tabindex={rowsFocusable ? (i === 0 ? 0 : -1) : undefined}
	onfocus={rowsFocusable
		? (e: FocusEvent) => {
				// Rows that select or open are one tab stop for the whole body
				// (roving: the row last focused, else the first), so they have
				// a keyboard path without a stop per row. The stop moves in
				// the DOM, not in state.
				const tr = e.currentTarget as HTMLTableRowElement;
				if (e.target !== tr || tr.tabIndex === 0) return;
				tr.parentElement
					?.querySelectorAll<HTMLElement>("tr[data-row-id][tabindex='0']")
					.forEach((other) => (other.tabIndex = -1));
				tr.tabIndex = 0;
			}
		: undefined}
	class={cn(
		onRowClick && 'cursor-pointer',
		rowsFocusable && 'outline-none',
		menuOpen && MENU_ROW[shapeVariant],
		grouped && '*:border-transparent',
		'data-snap-rule:*:duration-0',
		// Rows each stack on their own (z-10); the one holding a raised
		// editor lifts above the rows after it, so the field covers them.
		'has-[[data-cell-expanded]]:z-30',
		// A focused row looks hovered: Table moves its highlight to
		// it, and its checkbox takes the hover border, in place of
		// a blue ring around the row or the box.
		'[&_[role=checkbox]:focus-visible]:ring-0',
		'[&:is(:focus-visible,:has(:focus-visible))_[role=checkbox]]:border-foreground/40',
	)}
>
	{#if tooltipsShared}
		<TooltipGroup>{@render rowCells()}</TooltipGroup>
	{:else}
		{@render rowCells()}
	{/if}
</TableRow>
