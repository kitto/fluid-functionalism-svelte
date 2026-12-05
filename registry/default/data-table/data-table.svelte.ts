// Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (hooks and helpers)
import {
	functionalUpdate,
	getCoreRowModel,
	getExpandedRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	type Column,
	type ColumnDef,
	type ColumnSizingState,
	type Row,
	type RowData,
	type Table as TanStackTable,
	type TableOptions,
} from '@tanstack/table-core';
import { getContext, setContext, untrack, type Snippet } from 'svelte';
import { cn } from '#lib/utils.js';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { BadgeColor } from '#lib/components/ui/badge/index.js';
import { createSvelteTable } from './create-table.svelte.js';
import { renderComponent } from './render.js';
import RowHandle from './row-handle.svelte';
import SelectAllCell from './select-all-cell.svelte';
import SelectRowCell from './select-row-cell.svelte';
import RowActionsCell from './row-actions-cell.svelte';

// ---------------------------------------------------------------------------
// DataTable is TanStack Table drawn with the library's Table: the same fluid
// hover row highlight, plus sorting, search, column visibility, row
// selection and pagination. TanStack owns the state; these parts only read
// and set it, so any part can be left out or swapped for your own.
//
//   const table = useDataTable(() => ({ data, columns }));
//   <DataTableSearch {table} column="email" />
//   <DataTable {table} />
//   <DataTablePagination {table} />
// ---------------------------------------------------------------------------

declare module '@tanstack/table-core' {
	// TData and TValue go unused: the declaration must match TanStack's own (upstream turns off
	// no-unused-vars on this line; the autofixer's linter has no such rule).
	interface ColumnMeta<TData extends RowData, TValue> {
		/** The column's name in the Columns menu. Defaults to a string `header`,
		 *  then the column id. */
		label?: string;
		/** Classes for the column's header and body cells, e.g. a width. */
		className?: string;
		/** How the column's text fits its width: `1` cuts it to one line with an
		 *  ellipsis, `2` stops it after two, `"wrap"` lets it run. Give the
		 *  column room with `className: "w-full"`; omitted, the text stays on
		 *  one line (cut short when the table resizes). */
		lines?: 1 | 2 | 'wrap';
		/** An icon before the header's title. DataTable draws it for a string
		 *  `header`; DataTableColumnHeader draws it inside its sort button. */
		icon?: IconComponent;
		/** How DataTableFilters filters the column: `"text"` (contains),
		 *  `"number"` (a min and a max), `"date"` (a range of days), options
		 *  (pick any of them), or `false` to leave it out. Omitted, it follows
		 *  the column's editor, then its values (numbers, ISO days, a few
		 *  repeated strings, or text). */
		filter?: DataTableFilterKind | false;
		/** A row's menu items, opened from its ⋯ and by right-clicking the row
		 *  (rowActionsColumn sets it). */
		// Svelte: a snippet that takes the row, in place of a function returning nodes.
		rowMenu?: Snippet<[Row<TData>]>;
		/** Makes the column's cells editable when DataTable has `onCellEdit`:
		 *  `"text"` a text field, `"number"` a field with a list of `options`
		 *  that also takes any number typed, `"date"` a date picker, `"tags"` a
		 *  chips field over `options` (`creatable` adds what's typed),
		 *  `"select"` one of `options` from a menu. The editor draws the cell in
		 *  place of the column's `cell`, except a select: its trigger shows the
		 *  column's own cell (a badge stays a badge). */
		editor?: DataTableEditor;
	}
}

export type DataTableEditor =
	| 'text'
	| 'number'
	| 'date'
	| 'tags'
	| {
			type: 'text';
			placeholder?: string;
			/** Shows the value as a link at rest: a click on the text follows
			 *  it, a click beside it edits (F2 from the focused link too).
			 *  `true` links the value itself (https:// added when it has no
			 *  scheme); a function builds the address. */
			link?: boolean | ((value: string) => string);
	  }
	| { type: 'number'; options?: readonly number[]; placeholder?: string }
	| { type: 'date'; placeholder?: string }
	| { type: 'tags'; options?: readonly string[]; creatable?: boolean; placeholder?: string }
	| { type: 'select'; options: readonly DataTableSelectOption[] };

/** A select editor's option: a value, or a value with a Badge color that
 *  the menu shows as the option's dot (match the cell's badge). */
export type DataTableSelectOption = string | { value: string; label?: string; color?: BadgeColor };

/** A text filter's condition, in the order its menu lists them. */
export const TEXT_OPS = [
	'is',
	'is not',
	'contains',
	'does not contain',
	'starts with',
	'ends with',
	'is empty',
	'is not empty',
] as const;
export type DataTableTextOp = (typeof TEXT_OPS)[number];

/** The search's text, on every column (a string) or on one. */
export type DataTableSearchValue = string | { column: string; query: string };

/** The global filter's test, which DataTableSearch sets: the text, without
 *  case, in any column, or in the one column it names. */
export function dataTableSearchFn<TData>(
	row: Row<TData>,
	columnId: string,
	search: DataTableSearchValue,
) {
	const query = (typeof search === 'string' ? search : (search?.query ?? '')).trim().toLowerCase();
	if (!query) return true;
	if (typeof search === 'object' && search.column !== columnId) return false;
	const value = row.getValue(columnId);
	const text = Array.isArray(value) ? value.join(' ') : String(value ?? '');
	return text.toLowerCase().includes(query);
}

/** How a column filters (see `meta.filter`). */
export type DataTableFilterKind =
	| 'text'
	| 'number'
	| 'date'
	| { type: 'options'; options: readonly DataTableSelectOption[] };

/** A column's filter value, as DataTableFilters sets it. A plain string
 *  (DataTableSearch on one column) means "contains". */
export type DataTableFilterValue =
	| string
	| {
			kind: 'text';
			query: string;
			/** How the text matches. @default "contains" */
			op?: DataTableTextOp;
	  }
	| {
			kind: 'options';
			values: string[];
			/** Rows with any of the values, or with none of them. @default "is" */
			op?: 'is' | 'is not';
	  }
	| { kind: 'number'; min?: number; max?: number }
	| {
			kind: 'date';
			/** Between `from` and `to` (both days included), before `to`, or
			 *  after `from`. @default "between" */
			op?: 'between' | 'before' | 'after';
			from?: string;
			to?: string;
	  };

/** One edit, as DataTable's `onCellEdit` receives it. Write `value` into
 *  your data: the table shows what your data holds. */
export interface DataTableCellEdit<TData> {
	row: Row<TData>;
	columnId: string;
	/** A string for text, a number (or null when emptied) for number, a Date
	 *  (an ISO "YYYY-MM-DD" when the cell held a string) or null for date,
	 *  a string[] for tags. */
	value: unknown;
}

// ── useDataTable ─────────────────────────────────────────

export type UseDataTableOptions<TData> = Omit<TableOptions<TData>, 'getCoreRowModel'> & {
	/** Rows per page. @default 10 */
	pageSize?: number;
	/** Starts with the filter chips row tucked away while filters are set
	 *  (the DataTableFilters button shows it): for a table that opens on a
	 *  saved view, where the view's name says what is filtered. @default false */
	filtersHidden?: boolean;
	/** The reader showed or hid the chips row with the DataTableFilters
	 *  button: keep it with their preferences (a cookie, storage, your
	 *  database) and hand it back as `filtersHidden` next time. Not called
	 *  when the row comes back on its own, for a filter just added, nor
	 *  for `table.setFiltersHidden` called from code. */
	onFiltersHiddenChange?: (hidden: boolean) => void;
};

/** A column definition's id, as TanStack derives it: its `id`, else its
 *  accessorKey (dots become underscores), else a string `header`. */
export function defId<TData>(def: ColumnDef<TData, unknown>): string | undefined {
	if (def.id !== undefined) return def.id;
	if ('accessorKey' in def && def.accessorKey != null)
		return String(def.accessorKey).replace(/\./g, '_');
	return typeof def.header === 'string' ? def.header : undefined;
}

// The ready-made columns that hold controls, not data: the row handle and
// the selection boxes lead (in that order), the row menu closes.
export const LEADING_COLUMNS = ['drag', 'select'];
export const UTILITY_COLUMNS = new Set([...LEADING_COLUMNS, 'actions']);

/** The definitions that become columns, through any column groups. */
function leafDefs<TData>(defs: ColumnDef<TData, unknown>[]): ColumnDef<TData, unknown>[] {
	return defs.flatMap((def) => ('columns' in def && def.columns ? leafDefs(def.columns) : [def]));
}

function defaultPinning<TData>(columns: ColumnDef<TData, unknown>[]) {
	const ids = leafDefs(columns).map(defId);
	const first = ids.find((id) => id !== undefined && !UTILITY_COLUMNS.has(id));
	return {
		left: [...LEADING_COLUMNS.filter((id) => ids.includes(id)), ...(first ? [first] : [])],
		right: ids.includes('actions') ? ['actions'] : [],
	};
}

/** useReactTable with the row models every part here reads: sorted,
 *  filtered and paginated. Anything TanStack accepts still goes through. */
// Svelte: the options come through a getter (see DIVERGENCES.md), and the same table object
// serves for the table's whole life, its state read reactively.
export function useDataTable<TData>(
	options: () => UseDataTableOptions<TData>,
): DataTableInstance<TData> {
	const coreRowModel = getCoreRowModel<TData>();
	const sortedRowModel = getSortedRowModel<TData>();
	const filteredRowModel = getFilteredRowModel<TData>();
	const paginationRowModel = getPaginationRowModel<TData>();
	const expandedRowModel = getExpandedRowModel<TData>();
	// Read once: the hook's own options start the table off.
	const start = untrack(options);
	const startFiltersHidden = start.filtersHidden ?? false;
	const resolved = $derived.by((): TableOptions<TData> => {
		const {
			pageSize = 10,
			filtersHidden: _hidden,
			onFiltersHiddenChange: _onHidden,
			initialState,
			...rest
		} = options() as UseDataTableOptions<TData>;
		return {
			getCoreRowModel: coreRowModel,
			getSortedRowModel: sortedRowModel,
			getFilteredRowModel: filteredRowModel,
			getPaginationRowModel: paginationRowModel,
			// Sub-rows (getSubRows): an open row shows its children under it, on
			// its own page (a page holds its parents, however many children they
			// open), and a search that matches a child keeps its parent.
			getExpandedRowModel: expandedRowModel,
			paginateExpandedRows: false,
			filterFromLeafRows: true,
			// Every column sorts ascending first, numbers included (TanStack's own
			// default starts numbers descending), so a header click is predictable.
			sortDescFirst: false,
			// Widths follow the pointer while a resize handle is dragged.
			columnResizeMode: 'onChange',
			// The search reads every column with an accessor. TanStack's own rule
			// goes by the first row's value (a string or a number), which leaves
			// out tags, dates, and any column whose first row is empty.
			getColumnCanGlobalFilter: () => true,
			// The page holds through a data change. TanStack's default returns to
			// the first page whenever `data` is a new array, which an edited cell,
			// a moved row, a delete or an undo each are: on page 2, any of them
			// threw you back to page 1. A new search, filter or sort still starts
			// from the first page, and a page past the end steps back (both below).
			autoResetPageIndex: false,
			...rest,
			// A dragged column stops at MIN_COLUMN_WIDTH (TanStack's own floor is
			// 20px, a header cut to one letter). Only the column being dragged:
			// measured widths and a reader's saved ones pass as they are.
			onColumnSizingChange: (updater) => {
				const clamp = (old: ColumnSizingState) => {
					const next = functionalUpdate(updater, old);
					const id = table.getState().columnSizingInfo.isResizingColumn;
					if (!id || next[id] === undefined || old[id] === undefined) return next;
					if (next[id] >= MIN_COLUMN_WIDTH || next[id] >= old[id]) return next;
					return { ...next, [id]: Math.min(old[id], MIN_COLUMN_WIDTH) };
				};
				if (rest.onColumnSizingChange) rest.onColumnSizingChange(clamp);
				else table.setState((state) => ({ ...state, columnSizing: clamp(state.columnSizing) }));
			},
			// Every column filters the way DataTableFilters sets it, unless it
			// brings its own filterFn; DataTableSearch has the global filter.
			// A column shown after the widths were read (from the Columns menu)
			// takes this default: TanStack's 150px plus 16, so a short header and
			// its sort arrow have room.
			defaultColumn: {
				filterFn: dataTableFilterFn as never,
				size: ADDED_COLUMN_WIDTH,
				...rest.defaultColumn,
			},
			globalFilterFn: rest.globalFilterFn ?? (dataTableSearchFn as never),
			initialState: {
				// A wide table keeps its edges in view: the boxes and the first data
				// column on the left, the row menus on the right. They only stick
				// once the table scrolls sideways. Pass `columnPinning` to choose
				// others, or `enableColumnPinning: false` for none.
				columnPinning:
					rest.enableColumnPinning === false
						? { left: [], right: [] }
						: defaultPinning(rest.columns),
				...initialState,
				pagination: { pageIndex: 0, pageSize, ...initialState?.pagination },
			},
		};
	});
	const table = createSvelteTable<TData>(() => resolved);

	const ownPaging = $derived.by(() => {
		const own = options();
		return own.autoResetPageIndex === undefined && !own.manualPagination;
	});
	const resultKey = () => {
		const state = table.getState();
		return JSON.stringify([state.columnFilters, state.globalFilter ?? '', state.sorting]);
	};
	let lastResultKey = untrack(resultKey);
	$effect.pre(() => {
		if (!ownPaging) return;
		const key = resultKey();
		const { pageIndex } = table.getState().pagination;
		// What the rows are (a search, a filter) or their order (a sort)
		// changed: back to the first page.
		if (lastResultKey !== key) {
			lastResultKey = key;
			if (pageIndex !== 0) untrack(() => table.setPageIndex(0));
			return;
		}
		// Fewer rows than before (a delete on the last page): the last page
		// that still has rows.
		const last = Math.max(0, table.getPageCount() - 1);
		if (pageIndex > last) untrack(() => table.setPageIndex(last));
	});
	// A saved column order names every column there was when it was made.
	// One that came later (the row handles or the boxes turned on, a column
	// added) would follow TanStack's rule and land after all of them: the
	// handles at the far end, where they don't show. The control columns
	// hold their ends whatever the saved order says, and a new data column
	// goes before the row menus.
	$effect.pre(() => {
		const savedOrder = table.getState().columnOrder;
		if (savedOrder.length === 0) return;
		const all = table.getAllLeafColumns().map((c) => c.id);
		const data = (id: string) => !UTILITY_COLUMNS.has(id);
		const next = [
			...LEADING_COLUMNS.filter((id) => all.includes(id)),
			...savedOrder.filter(data),
			...all.filter((id) => data(id) && !savedOrder.includes(id)),
			...(all.includes('actions') ? ['actions'] : []),
		];
		if (next.join() !== savedOrder.join()) untrack(() => table.setColumnOrder(next));
	});

	// Per-column text fitting chosen in the Columns menu, over each column's
	// own `meta.lines`. TanStack has no slot for it, so it lives here and
	// rides on the table below.
	let columnLines = $state.raw<Record<string, ColumnLines>>({});
	// DataTable installs its layout snapshot here, so a change made outside
	// it (the Columns menu, Wrap text) can be animated.
	let capture: () => void = () => {};
	// DataTable installs this, so a part outside it (the search field's ↓)
	// can hand focus to the rows.
	let focus: () => boolean = () => false;
	let root: () => HTMLElement | null = () => null;
	// The filter a part asked to open (a column's header menu, the Filter
	// menu): DataTableFilterChips opens that chip's editor. The count opens
	// a chip that's already there again.
	let filterRequest = $state.raw<{ id: string; n: number; met?: boolean } | null>(null);
	// Asked for once: when the filter goes (removed, or a saved view without
	// it opened), the request goes with it, so the filter coming back later
	// shows its chip closed. `met` marks a request whose filter has been in
	// the state, for a filter kept outside that lands a render after its request.
	// Svelte: upstream sets this while rendering; here a pre-effect does, before the chips read it.
	$effect.pre(() => {
		const request = filterRequest;
		if (!request) return;
		const filtered = table.getState().columnFilters.some((f) => f.id === request.id);
		if (filtered && !request.met) filterRequest = { ...request, met: true };
		else if (request.met && !filtered) filterRequest = null;
	});
	// How many DataTableFilterChips are mounted to show added filters.
	// State: the headers' menus read it (their Filter item), so mounting or
	// unmounting the chips must redraw them.
	let chipsMounted = $state(0);
	// The chips row tucked away by its button (DataTableFilters, which
	// toggles the row while filters are set). The filters stay on.
	let filtersHidden = $state(startFiltersHidden);
	const extras: DataTableExtras = {
		get columnLines() {
			return columnLines;
		},
		_registerLayout: (next) => {
			capture = next;
		},
		captureLayout: () => capture(),
		_registerFocus: (next) => {
			focus = next;
		},
		focusFirstRow: () => focus(),
		_registerRoot: (get) => {
			root = get;
		},
		getRootElement: () => root(),
		get filterRequest() {
			return filterRequest;
		},
		_registerChips: (mounted) => {
			// Svelte: called from the chips' effect, so the count is read untracked.
			chipsMounted = untrack(() => chipsMounted) + (mounted ? 1 : -1);
		},
		get filtersHidden() {
			return filtersHidden;
		},
		// The reader's own press on the DataTableFilters button: the one
		// change that is reported. Set from code (setFiltersHidden below,
		// the row back with no filter left to tuck away), it is not theirs
		// to remember.
		// Svelte: the options getter is read at the press, so the latest callback is called
		// (upstream keeps it in a ref).
		_pressFiltersHidden: (hidden) => {
			filtersHidden = hidden;
			if (hidden) filterRequest = null;
			untrack(options).onFiltersHiddenChange?.(hidden);
		},
		setFiltersHidden: (hidden) => {
			filtersHidden = hidden;
			// The chip last asked to open has been seen: brought back, the
			// row shows its chips closed instead of opening that one again.
			if (hidden) filterRequest = null;
		},
		openFilter: (id) => {
			const column = table.getAllLeafColumns().find((c) => c.id === id);
			const kind = column ? filterOf(table, column) : null;
			if (!column || !kind) return false;
			// A filter that's already set just opens again.
			if (!table.getState().columnFilters.some((f) => f.id === id)) {
				column.setFilterValue(emptyFilter(kind.type));
				table.setPageIndex(0);
			}
			filterRequest = { id, n: (untrack(() => filterRequest)?.n ?? 0) + 1 };
			// A filter asked for is one to look at: the row comes back.
			filtersHidden = false;
			return true;
		},
		canOpenFilter: () => chipsMounted > 0,
		setColumnLines: (id, lines, animate = true) => {
			if (animate) capture();
			const next = { ...untrack(() => columnLines) };
			if (lines === undefined) delete next[id];
			else next[id] = lines;
			columnLines = next;
		},
	};
	Object.defineProperties(table, Object.getOwnPropertyDescriptors(extras));
	return table as DataTableInstance<TData>;
}

export type ColumnLines = 1 | 2 | 'wrap';

/** What useDataTable adds to TanStack's table: the Columns menu's
 *  per-column text fitting. */
export interface DataTableExtras {
	columnLines: Record<string, ColumnLines>;
	/** Records the table's layout so the next change to it animates. Call it
	 *  right before a change of your own (columns, wrapping, alignment). */
	captureLayout: () => void;
	/** @internal DataTable installs its layout snapshot here. */
	_registerLayout: (capture: () => void) => void;
	/** Moves focus to the first body row (or its first control). False when
	 *  there is no row to focus. */
	focusFirstRow: () => boolean;
	/** @internal DataTable installs focusFirstRow here. */
	_registerFocus: (focus: () => boolean) => void;
	/** The table's outer box, once DataTable has mounted. */
	getRootElement: () => HTMLElement | null;
	/** @internal DataTable installs getRootElement here. */
	_registerRoot: (get: () => HTMLElement | null) => void;
	/** Overrides a column's `meta.lines`; `undefined` hands it back. */
	/** `animate: false` sets it without the rows gliding to their new
	 *  heights: for a change that comes with other rows altogether. */
	setColumnLines: (id: string, lines: ColumnLines | undefined, animate?: boolean) => void;
	/** Adds a filter on the column (or opens the one it has), its chip's
	 *  editor open. False when the column can't filter. */
	openFilter: (id: string) => boolean;
	/** Whether a DataTableFilterChips is mounted to show added filters. */
	canOpenFilter: () => boolean;
	/** The filter last asked to open, counted. */
	filterRequest: { id: string; n: number; met?: boolean } | null;
	/** @internal DataTableFilterChips counts itself here. */
	_registerChips: (mounted: boolean) => void;
	/** Whether the chips row is tucked away while filters are set (the
	 *  DataTableFilters button toggles it). The filters still apply. */
	filtersHidden: boolean;
	setFiltersHidden: (hidden: boolean) => void;
	/** @internal The DataTableFilters button: sets it and reports it. */
	_pressFiltersHidden: (hidden: boolean) => void;
}

export type DataTableInstance<TData> = TanStackTable<TData> & DataTableExtras;

/** A column's text fitting: the menu's choice, else its own `meta.lines`.
 *  Parts accept a plain TanStack table too, which has no menu choices. */
export function linesOf<TData>(table: TanStackTable<TData>, column: Column<TData, unknown>) {
	return (
		(table as Partial<DataTableExtras>).columnLines?.[column.id] ?? column.columnDef.meta?.lines
	);
}

/** A row move: `rows` (in their current order) go right before or after
 *  `target`, which is never one of them. */
export interface DataTableRowMove<TData> {
	rows: Row<TData>[];
	target: Row<TData>;
	place: 'before' | 'after';
}

/** `data` with a move applied: the moved rows, kept in order, right before
 *  or after the target. Rows are matched by identity (`row.original`). */
export function moveRows<TData>(data: readonly TData[], move: DataTableRowMove<TData>): TData[] {
	const moved = new Set(move.rows.map((r) => r.original));
	const rest = data.filter((item) => !moved.has(item));
	const at = rest.indexOf(move.target.original);
	if (at < 0) return [...data];
	const index = move.place === 'before' ? at : at + 1;
	return [...rest.slice(0, index), ...data.filter((item) => moved.has(item)), ...rest.slice(index)];
}

/** How far the title and the toolbar step in to start where the first data
 *  column's text does: past the row handles (20px) and the boxes (28px). */
export function leadingGutter<TData>(table: TanStackTable<TData>) {
	const shown = (id: string) =>
		!!table
			.getAllLeafColumns()
			.find((c) => c.id === id)
			?.getIsVisible();
	const handles = shown('drag');
	const boxes = shown('select');
	return handles && boxes ? 'pl-12' : boxes ? 'pl-7' : handles ? 'pl-5' : undefined;
}

// The narrowest a column drags or steps to: room for a short header.
export const MIN_COLUMN_WIDTH = 64;
/** The width a column gets when it is shown after the others were sized. */
export const ADDED_COLUMN_WIDTH = 166;
/** The row-menu column: its 28px button with 4px each side, 4px less in
 *  compact (the button flush right, on the compact controls' line). */
export const ACTIONS_WIDTH = 36;
export const ACTIONS_COMPACT_TRIM = 4;

// ── Column order ─────────────────────────────────────────

/** A column's name in menus and filters: `meta.label`, a string header,
 *  or its id made readable ("lastActive" reads "Last active"). */
export function columnLabel<TData>(column: Column<TData, unknown>) {
	const header = column.columnDef.header;
	if (column.columnDef.meta?.label) return column.columnDef.meta.label;
	if (typeof header === 'string') return header;
	const words = column.id
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.replace(/[_-]+/g, ' ')
		.toLowerCase();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Every leaf column's id in display order: the saved columnOrder, then
 *  any columns it doesn't name, in definition order (TanStack's rule). */
export function columnOrderOf<TData>(table: TanStackTable<TData>) {
	const all = table.getAllLeafColumns().map((c) => c.id);
	const saved = table.getState().columnOrder.filter((id) => all.includes(id));
	return [...saved, ...all.filter((id) => !saved.includes(id))];
}

/** Data columns (with an accessor) move; selection and action columns hold
 *  their place at the ends, and columns pinned right at theirs. A column
 *  frozen on the left moves too: the freeze belongs to the place, not the
 *  column (see setOrderKeepingFrozen), so any column can be made the first. */
export const canReorder = <TData>(column: Column<TData, unknown>) =>
	column.accessorFn !== undefined && column.getIsPinned() !== 'right';

/** Every column in the order the table draws them: the left pins, the rest
 *  in their saved order, the right pins. */
export function drawnOrderOf<TData>(table: TanStackTable<TData>) {
	const order = columnOrderOf(table);
	const pin = table.getState().columnPinning;
	const left = (pin.left ?? []).filter((id) => order.includes(id));
	const right = (pin.right ?? []).filter((id) => order.includes(id));
	const held = new Set([...left, ...right]);
	return [...left, ...order.filter((id) => !held.has(id)), ...right];
}

/** Sets the column order, and keeps the left freeze where it was: as many
 *  data columns frozen as before, now the first ones of the new order.
 *  A column dropped ahead of the frozen one takes its place there, as
 *  freezing "the first column" means in a spreadsheet. */
export function setOrderKeepingFrozen<TData>(table: TanStackTable<TData>, order: string[]) {
	table.setColumnOrder(order);
	const pin = table.getState().columnPinning;
	const left = pin.left ?? [];
	// Looked up here, not with table.getColumn: the pin list names the
	// select and drag columns whether or not the table has them, and
	// getColumn logs an error for an id that is not there.
	const byId = new Map(table.getAllLeafColumns().map((c) => [c.id, c]));
	const isData = (id: string) => byId.get(id)?.accessorFn !== undefined;
	// Counted among the visible ones, like the places below: a frozen
	// column that is hidden would otherwise freeze one more visible column.
	const frozen = left.filter((id) => isData(id) && byId.get(id)?.getIsVisible()).length;
	if (frozen === 0) return;
	const right = new Set(pin.right ?? []);
	// Only columns that may be frozen take a frozen place.
	const first = order
		.filter(
			(id) =>
				isData(id) && !right.has(id) && byId.get(id)?.getIsVisible() && byId.get(id)?.getCanPin(),
		)
		.slice(0, frozen);
	// Hidden frozen columns keep their pin for when they are shown again.
	const hidden = left.filter((id) => isData(id) && !byId.get(id)?.getIsVisible());
	const next = [...left.filter((id) => !isData(id)), ...first, ...hidden];
	if (next.join() !== left.join()) table.setColumnPinning((old) => ({ ...old, left: next }));
}

/** Moves `id` before or after `refId` among the reorderable columns, leaving
 *  every other column in its slot. */
export function moveColumn<TData>(
	table: TanStackTable<TData>,
	id: string,
	refId: string,
	place: 'before' | 'after',
) {
	if (id === refId) return;
	const all = table.getAllLeafColumns();
	const order = drawnOrderOf(table);
	const movable = new Set(all.filter(canReorder).map((c) => c.id));
	const slots = order.filter((c) => movable.has(c) && c !== id);
	const at = slots.indexOf(refId);
	if (at === -1) return;
	slots.splice(place === 'before' ? at : at + 1, 0, id);
	let next = 0;
	setOrderKeepingFrozen(
		table,
		order.map((c) => (movable.has(c) ? slots[next++] : c)),
	);
}

/** Puts the given columns in this order, leaving every other column (the
 *  selection and action columns, any not listed) in its slot. */
export function reorderColumns<TData>(table: TanStackTable<TData>, ids: string[]) {
	const order = drawnOrderOf(table);
	const listed = new Set(ids);
	let next = 0;
	const reordered = order.map((c) => (listed.has(c) ? ids[next++] : c));
	if (reordered.join() === order.join()) return;
	(table as Partial<DataTableExtras>).captureLayout?.();
	setOrderKeepingFrozen(table, reordered);
}

// ── Dates ────────────────────────────────────────────────

/** "YYYY-MM-DD" (or a string that starts with one, as dayOf reads them)
 *  read as that day where the viewer is (not UTC midnight, which lands on
 *  the day before west of Greenwich), or a Date as is. */
export function toDate(value: unknown): Date | undefined {
	if (value instanceof Date) return value;
	if (typeof value !== 'string') return undefined;
	const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
	if (!match) return undefined;
	const [y, m, d] = match.slice(1).map(Number);
	return y && m && d ? new Date(y, m - 1, d) : undefined;
}

export function toIsoDay(date: Date) {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const editorType = (e: DataTableEditor) => (typeof e === 'string' ? e : e.type);

// ── useUndoableRows ──────────────────────────────────────

interface UndoStep<T> {
	/** What the step did, for an Undo toast: "Deleted 3 rows". */
	label: string;
	before: T[];
	after: T[];
	/** Edits to one cell, typed in a burst, merge into one step. */
	mergeKey?: string;
	at: number;
}

export interface UseUndoableRowsOptions<T> {
	/** A row's id, as getRowId gives it to the table. */
	getId: (row: T) => string;
	/** Steps kept to undo. @default 100 */
	limit?: number;
}

// A cell's keystrokes within this long of each other undo as one step.
const MERGE_MS = 1000;

/** Rows you can change and take back: every change through it is a step
 *  that undo reverses and redo plays again. A cell typed in a burst is one
 *  step, so ⌘Z takes back the word, not the last letter. Pass `rows` to
 *  useDataTable and `undo` / `redo` to DataTable's onUndo / onRedo. */
// Svelte: returns a live object; read `rows` and the flags off it where they are used.
export function useUndoableRows<T>(
	initial: T[] | (() => T[]),
	{ getId, limit = 100 }: UseUndoableRowsOptions<T>,
) {
	let s = $state.raw({
		rows: typeof initial === 'function' ? initial() : initial,
		past: [] as UndoStep<T>[],
		future: [] as UndoStep<T>[],
		// Steps trimmed off the front at `limit`: stepCount keeps counting
		// past it, so a count read before a trim still names its step.
		dropped: 0,
	});
	const set = (next: (old: typeof s) => typeof s) => {
		s = next(untrack(() => s));
	};

	const apply = (label: string, change: (rows: T[]) => T[], mergeKey?: string) =>
		set((s) => {
			const after = change(s.rows);
			if (after === s.rows) return s;
			const now = Date.now();
			const last = s.past[s.past.length - 1];
			if (mergeKey && last?.mergeKey === mergeKey && now - last.at < MERGE_MS)
				return {
					...s,
					rows: after,
					past: [...s.past.slice(0, -1), { ...last, after, at: now }],
					future: [],
				};
			const step = { label, before: s.rows, after, mergeKey, at: now };
			const past = [...s.past, step];
			const over = Math.max(0, past.length - limit);
			return { rows: after, past: past.slice(over), future: [], dropped: s.dropped + over };
		});

	const edit = (id: string, change: Partial<T>, label = 'Edited a row') =>
		apply(
			label,
			(rows) => rows.map((r) => (getId(r) === id ? { ...r, ...change } : r)),
			// One cell's burst merges: the same row and the same fields.
			`${id}:${Object.keys(change).sort().join(',')}`,
		);

	const remove = (
		ids: readonly string[],
		label = `Deleted ${ids.length} ${ids.length === 1 ? 'row' : 'rows'}`,
	) =>
		apply(label, (rows) => {
			const next = rows.filter((r) => !ids.includes(getId(r)));
			return next.length === rows.length ? rows : next;
		});

	const insert = (
		items: readonly T[],
		index?: number,
		label = `Added ${items.length} ${items.length === 1 ? 'row' : 'rows'}`,
	) =>
		apply(label, (rows) => {
			const at = index === undefined ? rows.length : index;
			return [...rows.slice(0, at), ...items, ...rows.slice(at)];
		});

	const undo = () =>
		set((s) => {
			const step = s.past[s.past.length - 1];
			if (!step) return s;
			return { ...s, rows: step.before, past: s.past.slice(0, -1), future: [step, ...s.future] };
		});

	// Back to how the rows were with `count` steps behind them: a toast's
	// Undo takes back its own step (and anything done since), not whatever
	// happened last.
	const undoTo = (count: number) =>
		set((s) => {
			// `count` is a stepCount: steps ever taken, trimmed ones included.
			// A step trimmed away can't be undone: back as far as there is.
			const at = Math.max(0, count - s.dropped);
			if (at >= s.past.length) return s;
			const undone = s.past.slice(at);
			return {
				...s,
				rows: undone[0].before,
				past: s.past.slice(0, at),
				future: [...undone, ...s.future],
			};
		});

	const redo = () =>
		set((s) => {
			const step = s.future[0];
			if (!step) return s;
			return { ...s, rows: step.after, past: [...s.past, step], future: s.future.slice(1) };
		});

	// Other rows altogether (another source, a reload): nothing of the old
	// ones is left to go back to.
	const reset = (rows: T[]) => {
		s = { rows, past: [], future: [], dropped: 0 };
	};

	return {
		get rows() {
			return s.rows;
		},
		/** Any change, as one step: `change` gets the rows and returns new ones. */
		apply,
		/** Replaces the rows and forgets the steps: for new data, not a change. */
		reset,
		edit,
		remove,
		insert,
		undo,
		undoTo,
		redo,
		/** Steps taken so far: read it before a change, pass it to undoTo. */
		get stepCount() {
			return s.dropped + s.past.length;
		},
		get canUndo() {
			return s.past.length > 0;
		},
		get canRedo() {
			return s.future.length > 0;
		},
		/** The step undo would take back, for a toast's text. */
		get lastStep() {
			return s.past[s.past.length - 1]?.label;
		},
	};
}

// ── Filters ──────────────────────────────────────────────

/** A day as "YYYY-MM-DD", from a Date (its local day) or a string that
 *  starts with one. */
export function dayOf(value: unknown): string | undefined {
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : toIsoDay(value);
	if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
	return undefined;
}

/** The filterFn every column gets by default: it reads the shapes
 *  DataTableFilters sets (and a plain string, "contains"). An empty filter
 *  keeps every row, so a chip being filled in hides nothing yet. */
export function dataTableFilterFn<TData>(
	row: Row<TData>,
	columnId: string,
	filter: DataTableFilterValue,
) {
	const value = row.getValue(columnId);
	if (filter == null) return true;
	if (typeof filter === 'string' || filter.kind === 'text') {
		const op = typeof filter === 'string' ? 'contains' : (filter.op ?? 'contains');
		const text = (Array.isArray(value) ? value.join(' ') : String(value ?? ''))
			.trim()
			.toLowerCase();
		if (op === 'is empty') return text === '';
		if (op === 'is not empty') return text !== '';
		const query = (typeof filter === 'string' ? filter : filter.query).trim().toLowerCase();
		// A condition with nothing typed yet hides nothing.
		if (!query) return true;
		if (op === 'is') return text === query;
		if (op === 'is not') return text !== query;
		if (op === 'does not contain') return !text.includes(query);
		if (op === 'starts with') return text.startsWith(query);
		if (op === 'ends with') return text.endsWith(query);
		return text.includes(query);
	}
	if (filter.kind === 'options') {
		if (filter.values.length === 0) return true;
		const have = Array.isArray(value) ? value.map(String) : [String(value ?? '')];
		const any = have.some((v) => filter.values.includes(v));
		return filter.op === 'is not' ? !any : any;
	}
	if (filter.kind === 'number') {
		if (filter.min === undefined && filter.max === undefined) return true;
		if (value === null || value === undefined || value === '') return false;
		const n = Number(value);
		if (Number.isNaN(n)) return false;
		return (
			(filter.min === undefined || n >= filter.min) && (filter.max === undefined || n <= filter.max)
		);
	}
	const dateOp = filter.op ?? 'between';
	const bound =
		dateOp === 'before' ? filter.to : dateOp === 'after' ? filter.from : filter.from || filter.to;
	if (!bound) return true;
	const day = dayOf(value);
	if (!day) return false;
	if (dateOp === 'before') return day < filter.to!;
	if (dateOp === 'after') return day > filter.from!;
	return (!filter.from || day >= filter.from) && (!filter.to || day <= filter.to);
}

export type ResolvedFilter =
	| { type: 'text' | 'number' | 'date' }
	| { type: 'options'; options: { value: string; label: string; color?: BadgeColor }[] };

export const optionOf = (o: DataTableSelectOption) =>
	typeof o === 'string'
		? { value: o, label: o }
		: { value: o.value, label: o.label ?? o.value, color: o.color };

/** How a column filters: its `meta.filter`, else its editor, else what its
 *  values look like. */
export function filterOf<TData>(
	table: TanStackTable<TData>,
	column: Column<TData, unknown>,
): ResolvedFilter | null {
	const meta = column.columnDef.meta;
	if (meta?.filter === false) return null;
	if (meta?.filter) {
		return typeof meta.filter === 'string'
			? { type: meta.filter }
			: { type: 'options', options: meta.filter.options.map(optionOf) };
	}
	const editor = meta?.editor;
	if (editor) {
		const type = editorType(editor);
		if (type === 'select' && typeof editor === 'object' && 'options' in editor && editor.options)
			return {
				type: 'options',
				options: (editor.options as readonly DataTableSelectOption[]).map(optionOf),
			};
		if (
			type === 'tags' &&
			typeof editor === 'object' &&
			'options' in editor &&
			editor.options?.length
		)
			return { type: 'options', options: (editor.options as readonly string[]).map(optionOf) };
		if (type === 'number' || type === 'date') return { type };
		if (type === 'text') return { type: 'text' };
	}
	// Read from the data through the accessor, not a row model: building a
	// row model here, in a part that renders before DataTable, arms
	// TanStack's page reset during hydration and fires it on a table that
	// hasn't mounted yet.
	const accessor = column.accessorFn;
	if (!accessor) return { type: 'text' };
	const values = table.options.data
		.slice(0, 500)
		.map((original, i) => accessor(original, i))
		.filter((v) => v !== null && v !== undefined && v !== '');
	if (values.length === 0) return { type: 'text' };
	if (values.every((v) => typeof v === 'number')) return { type: 'number' };
	// True or false: two options to pick from. As text it could only match
	// "true" and "false", never the Yes and No a cell shows for them.
	if (values.every((v) => typeof v === 'boolean'))
		return {
			type: 'options',
			options: [
				{ value: 'true', label: 'Yes' },
				{ value: 'false', label: 'No' },
			],
		};
	if (values.every((v) => dayOf(v) !== undefined)) return { type: 'date' };
	const flat = values.flatMap((v) => (Array.isArray(v) ? v : [v]));
	if (flat.every((v) => typeof v === 'string')) {
		const distinct = [...new Set(flat as string[])];
		// A few values, each repeated: a set to pick from rather than text.
		if (distinct.length <= 12 && distinct.length < flat.length)
			return { type: 'options', options: distinct.sort().map((v) => ({ value: v, label: v })) };
	}
	return { type: 'text' };
}

export const emptyFilter = (type: ResolvedFilter['type']): DataTableFilterValue =>
	type === 'options'
		? { kind: 'options', values: [] }
		: type === 'number'
			? { kind: 'number' }
			: type === 'date'
				? { kind: 'date' }
				: { kind: 'text', query: '' };

/** The table's filters, read from its state: the ones set (DataTableFilters
 *  chips) and every column that can filter, with its kind. The kinds are
 *  read again only when the data or the columns change. */
// Svelte: returns getters over a `$derived`, read where they are used.
export function useFilters<TData>(table: () => TanStackTable<TData>) {
	const kinds = $derived.by(() => {
		const t = table();
		void t.options.data;
		void t.options.columns;
		return untrack(
			() => new Map(t.getAllLeafColumns().map((c) => [c.id, filterOf(t, c)] as const)),
		);
	});
	const active = $derived(
		table()
			.getState()
			.columnFilters.filter(
				(f) => typeof f.value === 'object' && f.value !== null && 'kind' in f.value,
			),
	);
	const filterable = $derived(
		table()
			.getAllLeafColumns()
			.filter((c) => c.accessorFn !== undefined && c.getCanFilter())
			.map((column) => ({
				column,
				filter: kinds.get(column.id) ?? filterOf(table(), column),
			}))
			.filter(
				(c): c is { column: Column<TData, unknown>; filter: ResolvedFilter } => c.filter !== null,
			),
	);
	return {
		get active() {
			return active;
		},
		get filterable() {
			return filterable;
		},
	};
}

// ── DataTable ────────────────────────────────────────────

export interface DataTableEmpty {
	// Svelte: text or a snippet, for upstream's ReactNode.
	title?: string | Snippet;
	description?: string | Snippet;
	action?: Snippet;
}

// The skeleton → data hand-over: reveal-swap's fade on spring.moderate, with
// room to finish before the cells drop their skeletons.
export const SWAP_MS = 400;

// Skeleton bars vary in width like real text does; a fixed cycle keeps
// server and client renders identical.
export const SKELETON_WIDTHS = [72, 56, 88, 64, 48, 80, 60];

// The library's loading fill, the sidebar's skeleton color: the hover tint
// (4% of the foreground), lighter than shadcn Skeleton's own bg-accent.
export const SKELETON_FILL = 'bg-hover';

// Skeleton corners follow the shape setting, as the controls they stand in
// for do: the checkbox's own radius for its square, and for text bars the
// shape's character (rounded, a full pill, or sharp's 1px).
export const SKELETON_BOX_RADIUS = {
	rounded: 'rounded-[5px]',
	pill: 'rounded-[5px]',
	sharp: 'rounded-none',
} as const;
export const SKELETON_BOX_RADIUS_COMPACT = {
	rounded: 'rounded-[4px]',
	pill: 'rounded-[4px]',
	sharp: 'rounded-none',
} as const;
export const SKELETON_BAR_RADIUS = {
	rounded: 'rounded-[3px]',
	pill: 'rounded-full',
	sharp: 'rounded-[1px]',
} as const;
export type ShapeVariantKey = keyof typeof SKELETON_BAR_RADIUS;

/** Columns whose content is text to fade in (the selection and row-menu
 *  columns hold controls with hit areas that must not be clipped). */
export const textCell = (columnId: string) => !UTILITY_COLUMNS.has(columnId);

// Clicks that land on a control in the row belong to that control.
export const CONTROL =
	'button, a, input, select, textarea, [role=checkbox], [role=menuitem], [data-select-hit]';

// The header press fill's corners, per shape: the shape's item radius, as
// the ghost uses (literal classes, so Tailwind sees them).
export const PRESS_RADIUS = {
	rounded: 'after:rounded-lg',
	pill: 'after:rounded-[20px]',
	sharp: 'after:rounded-[1px]',
} as const;
// The same corners on a frozen header, whose fill is an element of its own.
export const PRESS_RADIUS_PINNED = {
	rounded: 'rounded-lg',
	pill: 'rounded-[20px]',
	sharp: 'rounded-[1px]',
} as const;

// A drag starts once the pointer has travelled this far, so a plain click
// on a header still sorts.
export const DRAG_THRESHOLD = 4;
// Edge auto-scroll while a header is dragged: within this many px of the
// table's left or right edge (the edge fade's width), the table scrolls up
// to this many px a second, faster nearer the edge. Time-based, so a slow
// frame rate scrolls as far; one step covers at most EDGE_SCROLL_MAX_DT ms.
export const EDGE_SCROLL_BAND = 48;
export const EDGE_SCROLL_SPEED = 720;
export const EDGE_SCROLL_MAX_DT = 50;
// Keyboard resizing moves a column this many px per arrow press.
export const RESIZE_STEP = 16;

/** How wide a header's own content is (text or elements), leaving out the
 *  resize handle and the drop marker. */
export function headerWidth(th: HTMLElement) {
	let left = Infinity;
	let right = -Infinity;
	const range = document.createRange();
	th.childNodes.forEach((node) => {
		// Layers laid over the cell (the resize handle, the menu's hidden
		// trigger, a pinned cell's fills) aren't its content.
		if (node instanceof HTMLElement) {
			if (node.hasAttribute('data-resize-handle')) return;
			const position = getComputedStyle(node).position;
			if (position === 'absolute' || position === 'fixed') return;
		}
		// Svelte: the markers Svelte leaves between blocks (empty text and comments) have no box.
		if (node.nodeType === Node.COMMENT_NODE) return;
		range.selectNode(node);
		const r = range.getBoundingClientRect();
		if (r.width === 0) return;
		left = Math.min(left, r.left);
		right = Math.max(right, r.right);
	});
	return right > left ? right - left : 0;
}

/** The `size` a column definition sets itself (TanStack fills in 150 for
 *  the rest), looked up by id through any column groups. */
export function ownSize<TData>(defs: ColumnDef<TData, unknown>[], id: string): number | undefined {
	for (const def of defs) {
		if (defId(def) === id) return def.size;
		if ('columns' in def && def.columns) {
			const found = ownSize(def.columns, id);
			if (found !== undefined) return found;
		}
	}
	return undefined;
}

// The most width a column takes for its content alone: past this, its
// text wraps or cuts short rather than crowd the columns beside it.
export const NATURAL_CAP = 240;

/** What a header's menu acts on: the table, and whether its columns move. */
export interface HeaderMenuContextValue {
	readonly table: TanStackTable<unknown>;
	readonly reorder: boolean;
	/** A column's menu opened or closed: its header stays pressed meanwhile. */
	onMenuOpenChange: (columnId: string, open: boolean) => void;
}
const HeaderMenuContext = Symbol('HeaderMenuContext');
export const setHeaderMenuContext = (value: HeaderMenuContextValue) =>
	setContext(HeaderMenuContext, value);
export const useHeaderMenuContext = () =>
	getContext<HeaderMenuContextValue | undefined>(HeaderMenuContext);

// ── Selection column ─────────────────────────────────────

// The row a range starts from, per table. Keyed by the table's getState
// function, the one object the table keeps for its whole life.
export const selectionAnchors = new WeakMap<object, string>();
// Told when a drag down the boxes starts and ends, per table (same key):
// the selection fill follows the pointer on the fast spring meanwhile.
export const dragSelectListeners = new WeakMap<object, (on: boolean) => void>();

/** Scrolls a row into view vertically, by as little as it takes, in its
 *  nearest scrolling box (a filled table's viewport, a panel) or the page.
 *  `topInset` keeps it clear of a sticky header. Measured by hand rather
 *  than scrollIntoView, which would also slide a wide table sideways. */
export function revealRow(row: HTMLElement, topInset: number) {
	let box: HTMLElement | null = row.parentElement;
	while (box && box !== document.body && box !== document.documentElement) {
		const overflow = getComputedStyle(box).overflowY;
		if ((overflow === 'auto' || overflow === 'scroll') && box.scrollHeight > box.clientHeight)
			break;
		box = box.parentElement;
	}
	const r = row.getBoundingClientRect();
	if (box && box !== document.body && box !== document.documentElement) {
		const b = box.getBoundingClientRect();
		const top = b.top + topInset;
		if (r.top < top) box.scrollTop -= top - r.top;
		else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom;
		return;
	}
	if (r.top < 0) window.scrollBy(0, r.top);
	else if (r.bottom > window.innerHeight) window.scrollBy(0, r.bottom - window.innerHeight);
}

/** Selects (or clears) every row on the page from one row to another. */
export function selectRange<TData>(
	table: TanStackTable<TData>,
	fromId: string,
	toId: string,
	value: boolean,
) {
	const ids = table.getRowModel().rows.map((row) => row.id);
	const a = ids.indexOf(fromId);
	const b = ids.indexOf(toId);
	if (a === -1 || b === -1) return;
	const range = ids.slice(Math.min(a, b), Math.max(a, b) + 1);
	table.setRowSelection((old) => {
		const next = { ...old };
		for (const id of range) {
			if (value) next[id] = true;
			else delete next[id];
		}
		return next;
	});
}

/** Drag down the boxes to select (or clear) a run of rows. The row pressed
 *  sets the direction: start on an empty box and the drag checks every row
 *  it covers, start on a checked one and it clears them. It covers a range
 *  from that row to the row under the pointer, not a trail: back off a row
 *  and it returns to how it was before the press. Near the scroll box's
 *  top or bottom edge, the box scrolls and the range follows. Escape (or a
 *  cancelled pointer) puts the whole selection back. The pressed row
 *  flips on the press, not the click, so the box answers at once; a press
 *  that never leaves its row is the click. At most one selection update a
 *  frame: a fast pointer crossing rows faster than the table renders
 *  lands on the latest range instead of queueing every row on the way. */
export function startDragSelect<TData>(
	e: PointerEvent & { currentTarget: EventTarget & HTMLElement },
	table: TanStackTable<TData>,
	row: Row<TData>,
) {
	if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || !row.getCanSelect())
		return;
	const hit = e.currentTarget;
	const tbody = hit.closest('tbody');
	if (!tbody) return;
	const trs = () => Array.from(tbody.querySelectorAll<HTMLElement>(':scope > tr[data-row-id]'));
	const startIndex = trs().findIndex((tr) => tr.dataset.rowId === row.id);
	if (startIndex === -1) return;

	const value = !row.getIsSelected();
	const snapshot = table.getState().rowSelection;
	const pointerId = e.pointerId;
	const slop = e.pointerType === 'touch' ? 10 : 2;
	const startY = e.clientY;
	let y = e.clientY;
	let current = startIndex;
	let applied = -1;
	let gate = 0;
	let dragging = false;
	let frame = 0;
	let last = 0;

	// The nearest box that scrolls vertically, else the page.
	let box: HTMLElement | null = tbody.parentElement;
	while (box && box !== document.body && box !== document.documentElement) {
		const overflow = getComputedStyle(box).overflowY;
		if ((overflow === 'auto' || overflow === 'scroll') && box.scrollHeight > box.clientHeight)
			break;
		box = box.parentElement;
	}
	const scroller = box && box !== document.body && box !== document.documentElement ? box : null;
	const head = tbody.parentElement?.querySelector('thead');

	const apply = (to: number) => {
		const list = trs();
		const lo = Math.min(startIndex, to);
		const hi = Math.max(startIndex, to);
		const next = { ...snapshot };
		for (let i = lo; i <= hi; i++) {
			const id = list[i]?.dataset.rowId;
			if (!id) continue;
			const r = table.getRow(id, true);
			if (!r?.getCanSelect()) continue;
			if (value) next[id] = true;
			else delete next[id];
		}
		applied = to;
		table.setRowSelection(() => next);
	};
	// The first change goes out at once; any more in the same frame wait
	// for it, and only the latest one is drawn.
	const request = () => {
		if (gate || current === applied) return;
		apply(current);
		gate = requestAnimationFrame(() => {
			gate = 0;
			request();
		});
	};

	/** The row under the pointer's height, clamped to the first and last. */
	const indexAt = (clientY: number) => {
		const list = trs();
		for (let i = 0; i < list.length; i++) {
			if (clientY < list[i].getBoundingClientRect().bottom) return i;
		}
		return list.length - 1;
	};

	const track = () => {
		const index = indexAt(y);
		if (!dragging) {
			if (index === startIndex || Math.abs(y - startY) < slop) return;
			dragging = true;
			document.getSelection()?.removeAllRanges();
			dragSelectListeners.get(table.getState)?.(true);
		}
		if (index === current) return;
		current = index;
		request();
	};

	// Scrolls toward an edge the pointer is near and has moved toward:
	// depth² × 14px a frame at 60Hz, faster the deeper into the 48px zone.
	const ZONE = 48;
	const tick = (now: number) => {
		frame = requestAnimationFrame(tick);
		const dt = last ? Math.min(now - last, 50) / (1000 / 60) : 1;
		last = now;
		if (!dragging) return;
		const rect = scroller?.getBoundingClientRect();
		let top = rect ? rect.top : 0;
		const bottom = rect ? rect.bottom : window.innerHeight;
		// Clear of a header stuck to the box's top.
		const headBottom = head?.getBoundingClientRect().bottom;
		if (headBottom !== undefined && headBottom > top && headBottom < top + ZONE * 2)
			top = headBottom;
		let step = 0;
		if (y > bottom - ZONE && y > startY + slop) {
			const depth = Math.min(1, (y - (bottom - ZONE)) / ZONE);
			step = Math.max(1, depth * depth * 14);
		} else if (y < top + ZONE && y < startY - slop) {
			const depth = Math.min(1, (top + ZONE - y) / ZONE);
			step = -Math.max(1, depth * depth * 14);
		}
		if (!step) return;
		if (scroller) scroller.scrollTop += step * dt;
		else window.scrollBy(0, step * dt);
	};

	const onMove = (ev: PointerEvent) => {
		if (ev.pointerId !== pointerId) return;
		y = ev.clientY;
		track();
	};
	// Scrolling (by the edge or the wheel) moves rows under a still pointer.
	const onScroll = () => track();
	const onKey = (ev: KeyboardEvent) => {
		if (ev.key !== 'Escape' || !dragging) return;
		// Not the table's Escape (clear all) nor a dialog's around it.
		ev.preventDefault();
		ev.stopPropagation();
		cancel();
	};
	const noSelect = (ev: Event) => ev.preventDefault();
	// The click the press ends in (if the browser sends one) would toggle
	// the pressed row again: the press already did. Gone after that click or the next press, so it
	// never eats a later one, whenever the timer gets to run.
	const swallowClick = (ev: MouseEvent) => {
		if (ev.detail === 0) return;
		ev.preventDefault();
		ev.stopPropagation();
		unswallow();
	};
	const unswallow = () => {
		window.removeEventListener('click', swallowClick, true);
		window.removeEventListener('pointerdown', unswallow, true);
	};

	const cleanup = () => {
		cancelAnimationFrame(frame);
		cancelAnimationFrame(gate);
		window.removeEventListener('pointermove', onMove);
		window.removeEventListener('pointerup', onUp);
		window.removeEventListener('pointercancel', onCancel);
		window.removeEventListener('blur', cancel);
		window.removeEventListener('keydown', onKey, true);
		(scroller ?? window).removeEventListener('scroll', onScroll);
		document.removeEventListener('selectstart', noSelect);
		delete tbody.dataset.dragSelect;
	};
	const end = (keep: boolean) => {
		cleanup();
		if (!keep) table.setRowSelection(() => snapshot);
		else {
			// Whatever the last frame held back.
			if (current !== applied) apply(current);
			selectionAnchors.set(table.getState, trs()[current]?.dataset.rowId ?? row.id);
		}
		if (dragging) dragSelectListeners.get(table.getState)?.(false);
		window.addEventListener('click', swallowClick, true);
		window.addEventListener('pointerdown', unswallow, true);
		setTimeout(unswallow);
	};
	function onUp(ev: PointerEvent) {
		if (ev.pointerId === pointerId) end(true);
	}
	function onCancel(ev: PointerEvent) {
		if (ev.pointerId === pointerId) end(false);
	}
	function cancel() {
		end(false);
	}

	// A touch would otherwise hand the pointer to the browser's scrolling.
	hit.releasePointerCapture?.(pointerId);
	tbody.dataset.dragSelect = '';
	window.addEventListener('pointermove', onMove);
	window.addEventListener('pointerup', onUp);
	window.addEventListener('pointercancel', onCancel);
	window.addEventListener('blur', cancel);
	window.addEventListener('keydown', onKey, true);
	(scroller ?? window).addEventListener('scroll', onScroll, { passive: true });
	document.addEventListener('selectstart', noSelect);
	frame = requestAnimationFrame(tick);
	// The pressed row answers now; its click is swallowed on release.
	apply(startIndex);
}

/** A hidden box that gets checked (select all, a range) shows up already
 *  checked: its border doesn't fade out while the box fades in, which
 *  flashed an empty outline on every row at once. The row under the
 *  pointer or holding focus keeps the Checkbox's own border fade. Nor
 *  does a box fade in or out on a selection change (Table marks the
 *  frame, `data-snap-rules`): a fade per row put every box on a layer of
 *  its own while its check drew, and on a real GPU the checks came and
 *  went a few rows at a time. Switched at once, they change together,
 *  with the fill. */
export const SELECT_SNAP =
	'group-[:not(:hover,:focus-within)]/row:[&_[role=checkbox]]:duration-0 group-data-snap-rules/table:duration-0';

// The selection bar, out of sight: 8px under its place, a little smaller.
export const BAR_SHOWN = { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' };
export const BAR_HIDDEN = { opacity: 0, y: 8, scale: 0.96, filter: 'blur(4px)' };

/** One block of rows in the drag's copy: the page background under the
 *  rows and the --active fill over them. */
export const GHOST_BLOCK =
	'absolute inset-x-0 overflow-hidden bg-background after:pointer-events-none after:absolute after:inset-0 after:z-10 after:bg-active';

/** A selection box shows only where it's wanted: on the row under the
 *  pointer or holding focus, on a checked (or, in the header, partly
 *  checked) box, and always on touch screens, which have no hover. A
 *  selection doesn't bring the rest up. The cell still takes the click
 *  while the box is hidden. */
export const SELECT_REVEAL = `opacity-0 transition-opacity duration-80 group-[.is-active]/row:opacity-100 in-[thead]:group-hover/row:opacity-100 group-focus-within/row:opacity-100 has-[[aria-checked=true],[aria-checked=mixed]]:opacity-100 [@media(hover:none)]:opacity-100 ${SELECT_SNAP}`;
/** A row's empty box is the one the highlight carries (SelectMarker), so
 *  its own stays hidden under the pointer's row: one box glides down the
 *  rows instead of each row's fading in and out. The row's own shows where
 *  it says more than the carried one: checked or partly checked, under the
 *  pointer itself or on the row holding keyboard focus (the darker hover
 *  border) while the highlight is on that row: once the pointer takes the
 *  highlight to another row, the focused row's box goes with it rather
 *  than staying behind as a second box. Also on touch screens, and in a
 *  frozen column (`--ff-frozen`) that nothing is carried over: a frozen
 *  cell is opaque and covers the highlight's box, so DataTable carries it
 *  over the frozen columns instead (PinnedMarkers) and turns this off. */
export const SELECT_REVEAL_CARRIED = `opacity-0 transition-opacity duration-80 group-[.is-active]/row:opacity-(--ff-frozen,0) hover:opacity-100! group-[.is-active:focus-visible]/row:opacity-100 group-[.is-active:has(:focus-visible)]/row:opacity-100 has-[[aria-checked=true],[aria-checked=mixed]]:opacity-100 [@media(hover:none)]:opacity-100 ${SELECT_SNAP}`;

// The row handles' column: 4px, then the 16px handle.
export const HANDLE_WIDTH = 20;

/** A ready-made first column of handles to drag rows by, before
 *  `selectColumn()` when there is one. Rows move once the table has
 *  `onRowReorder`; sub-rows travel with their parent and have no handle
 *  of their own. */
export function rowHandleColumn<TData>(): ColumnDef<TData> {
	return {
		id: 'drag',
		enableSorting: false,
		enableHiding: false,
		enableResizing: false,
		size: HANDLE_WIDTH,
		// Like the boxes' column: shrunk to its handle, no rule under it.
		meta: { className: 'w-0 pl-1 pr-0 border-b-transparent!' },
		cell: ({ row }) => (row.depth === 0 ? renderComponent(RowHandle, {}) : null),
	};
}

/** The selectable rows the search leaves, sub-rows included, on every page. */
export function selectableRows<TData>(table: TanStackTable<TData>) {
	return table.getFilteredRowModel().flatRows.filter((r) => r.getCanSelect());
}

/** The selected rows, each counted once at its highest selected level: a
 *  selected parent stands for its sub-rows, and a sub-row picked on its own
 *  counts for itself (a row model's `rows` holds top-level rows only). */
export function selectedRows<TData>(model: { flatRows: Row<TData>[] }) {
	return model.flatRows.filter(
		(row) => !row.getParentRows().some((parent) => parent.getIsSelected()),
	);
}

/** One state update for the whole result, whatever its size. */
export function selectAllRows<TData>(table: TanStackTable<TData>, value: boolean) {
	const rows = selectableRows(table);
	table.setRowSelection((prev) => {
		const next = { ...prev };
		for (const r of rows) {
			if (value) next[r.id] = true;
			else delete next[r.id];
		}
		return next;
	});
}

/** A ready-made first column of checkboxes: one per row, and a header box
 *  that selects every row the search leaves, on every page (a dash while
 *  only some are). Each
 *  box answers a click anywhere in its cell. Put it first in your
 *  `columns`. */
export function selectColumn<TData>(): ColumnDef<TData> {
	return {
		id: 'select',
		enableSorting: false,
		enableHiding: false,
		enableResizing: false,
		// 8px before the 16px box, so its focus ring never meets the row's edge
		// (or the scroll box's clip), and 4px after it; the next column's 8px
		// left padding makes 12px from box to text.
		size: 28,
		// w-0 shrinks the column to the box and its padding. The row
		// dividers start after it: its cells draw theirs transparent, so no
		// line runs above or below a box.
		meta: { className: 'w-0 pl-2 pr-1 border-b-transparent!' },
		header: ({ table }) =>
			renderComponent(SelectAllCell, { table: table as TanStackTable<unknown> }),
		cell: ({ row, table }) =>
			renderComponent(SelectRowCell, {
				table: table as TanStackTable<unknown>,
				row: row as Row<unknown>,
			}),
	};
}

// ── Row menu ─────────────────────────────────────────────

/** A ready-made last column for DataTableRowActions, hugging its 28px
 *  button with 4px each side (36px; 32px compact, the button flush right),
 *  so its ⋯ centers on the line the top bar's last button and the
 *  next-page arrow share; never sorted, hidden or resized. Put it last in
 *  your `columns`. */
// Svelte: `items` is a snippet that takes the row, for upstream's function returning nodes.
export function rowActionsColumn<TData>(
	items: Snippet<[Row<TData>]>,
	{ label }: { label?: string } = {},
): ColumnDef<TData> {
	return {
		id: 'actions',
		enableSorting: false,
		enableHiding: false,
		enableResizing: false,
		size: ACTIONS_WIDTH,
		meta: { className: 'w-0 px-1', rowMenu: items },
		cell: ({ row }) =>
			renderComponent(RowActionsCell, {
				items: items as Snippet<[Row<unknown>]>,
				row: row as Row<unknown>,
				label,
			}),
	};
}

// ── Sub-rows and pins ────────────────────────────────────

// A row whose right-click menu is open holds the hover fill in its own
// cells, rounded at its ends like the highlight. A frozen cell's own page
// color covers its fill, so its backdrop draws the fill instead, over the
// page color.
const MENU_PIN = '[&_[data-pin-bg]]:bg-[image:linear-gradient(var(--hover),var(--hover))]';
export const MENU_ROW = {
	rounded: `[&>td]:bg-hover [&>td:first-child]:rounded-l-lg [&>td:last-child]:rounded-r-lg ${MENU_PIN}`,
	pill: `[&>td]:bg-hover [&>td:first-child]:rounded-l-[20px] [&>td:last-child]:rounded-r-[20px] ${MENU_PIN}`,
	sharp: `[&>td]:bg-hover [&>td:first-child]:rounded-l-[1px] [&>td:last-child]:rounded-r-[1px] ${MENU_PIN}`,
} as const;

/** How many rows that weren't on screen mount in one commit: about a
 *  screenful. The rest of a longer page follows in batches of the same. */
export const ROW_BATCH = 30;

export interface PinInfo {
	side: 'left' | 'right';
	/** Px from its edge: the pinned columns' widths between. */
	offset: number;
	/** The pinned column nearest the scrolling ones: it carries the hairline. */
	edge: boolean;
	/** The table's first (or last) column: its fills round like the row's. */
	outer: boolean;
}

// Corner radii for a pinned cell's fills on the table's outer edge, per
// shape (literal classes, so Tailwind sees them): left / right match the
// hover (shape.bg), the corners the merged selection (shape.mergedBg,
// 16px in pill, not 20).
export const PIN_RADIUS = {
	left: { rounded: 'rounded-l-lg', pill: 'rounded-l-[20px]', sharp: 'rounded-l-[1px]' },
	right: { rounded: 'rounded-r-lg', pill: 'rounded-r-[20px]', sharp: 'rounded-r-[1px]' },
	tl: { rounded: 'rounded-tl-lg', pill: 'rounded-tl-2xl', sharp: 'rounded-tl-[1px]' },
	bl: { rounded: 'rounded-bl-lg', pill: 'rounded-bl-2xl', sharp: 'rounded-bl-[1px]' },
	tr: { rounded: 'rounded-tr-lg', pill: 'rounded-tr-2xl', sharp: 'rounded-tr-[1px]' },
	br: { rounded: 'rounded-br-lg', pill: 'rounded-br-2xl', sharp: 'rounded-br-[1px]' },
} as const;

/** A pinned cell's classes and offset. It sticks always and is always
 *  opaque (PinLayers), scrolled or not: the row's fills are drawn over the
 *  frozen columns instead of showing through them. A cell that turned
 *  opaque only once the table scrolled did so a frame or two after the
 *  scroll itself, which runs on the compositor, and the fill doubled or
 *  the text showed through in between. Only the edge's hairline follows
 *  the scroll: `--ff-pin` turns 1 while content passes under (a
 *  scroll-driven animation, PIN_CSS; in Firefox the root's data-x-start /
 *  data-x-end). */
// Svelte: the offset as a style string.
export function pinProps(pin: PinInfo | undefined) {
	if (!pin) return { className: undefined, style: undefined };
	const left = pin.side === 'left';
	return {
		className: cn(
			// z-[2]: above whatever a scrolling cell lifts to z-[1] (a date
			// editor's trigger, a chip's parts), which at an equal z painted over
			// the pinned cells in DOM order as it scrolled under them; a raised
			// editor (z-30) still covers them, as it covers its neighbors.
			// --ff-frozen: the cell covers what rides behind the table (the box
			// carried by the highlight), so its own box answers the hover, unless
			// the table carries one over the frozen columns (PIN_CSS).
			'sticky z-[2] [--ff-pin:0] [--ff-frozen:1]',
			// The cell's own bottom rule sits in its border, outside the layers
			// below (and out of reach where the cell clips), so the rules of the
			// cells scrolling under showed through it. A 1px strip
			// of the page color covers that border, and the cell's own rule
			// still draws over it. (A row's fill is drawn over the frozen
			// columns as a whole, strip included.)
			'bg-no-repeat [background-origin:border-box] [background-position:bottom] [background-size:100%_1px]',
			'[background-image:linear-gradient(var(--background),var(--background))]',
			left
				? 'ff-pin-l group-data-x-start/pin:[--ff-pin:1]'
				: 'ff-pin-r group-data-x-end/pin:[--ff-pin:1]',
		),
		style: left ? `left: ${pin.offset}px` : `right: ${pin.offset}px`,
	};
}

// The scroll-driven half of pinning: a pinned cell's `--ff-pin` flips to 1
// once the table has scrolled 1px past its side, read from the scroll box's
// own timeline, and shows the hairline at the frozen edge. One animation
// a side, on the table, that every pinned cell inherits from, rather than
// one running on each cell (three a row). Nothing a cell
// needs to hide what scrolls under it depends on this (see pinProps).
// Rendered once per page (React hoists and dedupes it by href).
export const PIN_CSS = `
@keyframes ff-fade-on { from { opacity: 0 } to { opacity: 1 } }
@keyframes ff-ride { from { transform: translateY(0) } to { transform: translateY(calc(-1 * var(--ff-scroll-y, 0px))) } }
@keyframes ff-fade-off { from { opacity: 1 } to { opacity: 0 } }
[data-ff-table] { --ff-fade: 48px; --ff-inset-l: 0px; --ff-inset-r: 0px; --ff-head: 0px; }
[data-ff-table] [data-slot=scroll-area-viewport][data-scroll-held] { overflow: hidden !important; }
[data-ff-table][data-text-editing] .table-row-highlight, [data-ff-table][data-text-editing] [data-row-hover] { visibility: hidden; }
[data-ff-table][data-no-row-hover] .table-row-highlight { background-color: transparent !important; }
[data-ff-table][data-no-row-hover] [data-row-hover] { visibility: hidden; }
[data-ff-table][data-text-editing] [data-pin-marker-band] { visibility: hidden; }
[data-ff-table][data-carry-box] tbody td[data-column-id=select], [data-ff-table][data-carry-grip] tbody td[data-column-id=drag] { --ff-frozen: 0; }
[data-ff-table][data-no-row-hover] tbody tr.is-active > td.text-muted-foreground { color: var(--muted-foreground); }
[data-ff-table][data-text-editing] tbody td[data-column-id=select] [role=checkbox][aria-checked=false], [data-ff-table][data-text-editing] tbody [data-row-handle] { visibility: hidden; }
.ff-fade-l, .ff-fade-r { opacity: 0; }
@supports (timeline-scope: --ff-table-x) {
  [data-slot=scroll-area][data-ff-table] { timeline-scope: --ff-table-x, --ff-table-y; }
  [data-ff-table] [data-slot=scroll-area-viewport] { scroll-timeline: --ff-table-x inline, --ff-table-y block; }
  .ff-ride { animation: ff-ride linear both; animation-timeline: --ff-table-y; }
  .ff-fade-l { animation: ff-fade-on linear both; animation-timeline: --ff-table-x; animation-range: 0 var(--ff-fade, 48px); }
  .ff-fade-r { animation: ff-fade-off linear both; animation-timeline: --ff-table-x; animation-range: calc(100% - var(--ff-fade, 48px)) 100%; }
}
@keyframes ff-pin-on { from { --ff-pin-l: 0 } to { --ff-pin-l: 1 } }
@keyframes ff-pin-off { from { --ff-pin-r: 1 } to { --ff-pin-r: 0 } }
@supports (animation-timeline: scroll()) {
  [data-ff-table] table { animation: ff-pin-on linear both, ff-pin-off linear both; animation-timeline: scroll(nearest inline), scroll(nearest inline); animation-range: 0px 2px, calc(100% - 2px) 100%; }
  [data-ff-table] .ff-pin-l { --ff-pin: var(--ff-pin-l, 0); }
  [data-ff-table] .ff-pin-r { --ff-pin: var(--ff-pin-r, 0); }
}`;

/** Whether two Row objects stand for the same record in the same place in
 *  the data. TanStack builds every Row again whenever `data` is a new
 *  array, so after one edit, one moved row, one undo or one delete, every
 *  row is a new object though all but a few hold the record they held. */
export function sameRecord(a: Row<unknown>, b: Row<unknown>): boolean {
	if (a === b) return true;
	return (
		a.id === b.id &&
		a.original === b.original &&
		a.index === b.index &&
		a.depth === b.depth &&
		a.parentId === b.parentId &&
		a.subRows.length === b.subRows.length &&
		a.subRows.every((sub, i) => sub.original === b.subRows[i].original)
	);
}

// ── Editable cells ───────────────────────────────────────

export interface EditContextValue {
	hold: () => void;
	release: () => void;
	commit: (row: Row<unknown>, columnId: string, value: unknown) => void;
}
const EditContext = Symbol('EditContext');
export const setEditContext = (value: EditContextValue) => setContext(EditContext, value);
export const useEditContext = () => getContext<EditContextValue | null>(EditContext) ?? null;

/** Holds the table's row order while the editor has focus, or a popup of
 *  its open (a calendar, a list). React carries focus events up from
 *  portals, so focus moving into the editor's popup reads as staying in.
 *  Leaving is checked a beat later: a closing popup hands focus back to
 *  its trigger after it has left.
 *  Svelte: called while a component initialises; `ref` is a getter. */
export function useEditHold(ctx: EditContextValue, ref: () => HTMLElement | null) {
	let active = false;
	let open = false;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const enter = () => {
		clearTimeout(timer);
		if (active) return;
		active = true;
		ctx.hold();
	};
	const check = () => {
		clearTimeout(timer);
		timer = setTimeout(() => {
			const inside = !!ref()?.contains(document.activeElement);
			if (!active || open || inside) return;
			active = false;
			ctx.release();
		}, 60);
	};
	// An editor that goes away mid-edit (its row filtered or paged out)
	// gives its hold back.
	const release = ctx.release;
	$effect(() => () => {
		clearTimeout(timer);
		if (active) release();
	});
	return {
		/** Focus inside, or a popup open. */
		busy: () => active || open,
		onFocus: enter,
		onBlur: check,
		onOpenChange: (next: boolean) => {
			open = next;
			if (next) enter();
			else check();
		},
	};
}
export type EditHold = ReturnType<typeof useEditHold>;

export interface EditorOptions {
	placeholder?: string;
	link?: boolean | ((value: string) => string);
	options?: readonly (number | string | Exclude<DataTableSelectOption, string>)[];
	creatable?: boolean;
}
export const editorOptions = (e: DataTableEditor): EditorOptions =>
	typeof e === 'string' ? {} : (e as EditorOptions);
export const itemText = (item: string | { value: string }) =>
	typeof item === 'string' ? item : item.value;

// Controls that carry their own field (Combobox, DatePicker) sit in the
// row's full height, reaching into the cell's padding just far enough that
// their text (or first chip) starts where the column's text does. The reach
// is each control's own inset less the cell's (12px, 10px compact).
// A control fills the row's height, so a focus ring drawn outside it would
// be cut by the cell's clip: rings inside the cell draw inset.
// Every ring inside an editor draws inset ([--tw-ring-inset:inset] on all of
// it, not only the focused element): a field whose wrapper rings for its
// focused input (the Combobox editors) reached past the cell, which clips.
export const CELL_CONTROL =
	'-my-(--table-cell-py) flex min-w-0 items-center [&>*]:min-w-0 [&>*]:flex-1 [&_:focus-visible]:ring-inset [&_*]:[--tw-ring-inset:inset]';
// The Combobox editors drop their field's ring and fills, like the text
// field: the cell's own text, with the text cursor.
export const BARE_FIELD =
	'ring-transparent hover:ring-transparent hover:bg-transparent focus-within:ring-transparent focus-within:bg-transparent cursor-text';

// A select's trigger: the row's full height, so a click anywhere in the
// cell opens it.
export const SELECT_TRIGGER =
	'flex h-[calc(1lh+2*var(--table-cell-py))] w-full min-w-0 cursor-pointer items-center text-left outline-none';

export const CELL_REACH = {
	// Combobox field: 10px in (8px compact).
	number: { default: '-mx-2.5', compact: '-mx-2' },
	// Ghost date trigger: 8px in (6px compact).
	date: { default: '-mx-2', compact: '-mx-1.5' },
	// Chips field: 10px in, the first chip pulled 4px back (8px, 4px compact).
	tags: { default: '-mx-1.5', compact: '-mx-1' },
} as const;

/** Esc in an editor only takes focus out of it: what was typed stays (it
 *  was written as it was typed), and nothing else hears the key (the
 *  selection, the page's own Escape). An editor whose popup is open (a
 *  list, a calendar, a menu) closes it first, and keys that come up from
 *  the popup itself are left to it. Focus goes to the editor's row, where
 *  rows take it, so the arrows and Tab carry on from there; left on the
 *  page, the next key started from nowhere. */
export function blurOnEscape(e: KeyboardEvent & { currentTarget: EventTarget & HTMLElement }) {
	if (e.key !== 'Escape' || e.defaultPrevented) return;
	const target = e.target as HTMLElement;
	if (!e.currentTarget.contains(target) || target.getAttribute('aria-expanded') === 'true') return;
	e.preventDefault();
	e.stopPropagation();
	const row = target.closest<HTMLElement>('tr[tabindex]');
	if (row) row.focus();
	else target.blur();
}

/** An editor taking focus brings its whole cell into the table's visible
 *  box first (sideways, by as little as it takes), so a cell half scrolled
 *  out of view never opens its menu or calendar beside the table, past the
 *  edge of whatever holds it. */
export function revealCell(e: FocusEvent | PointerEvent) {
	// Not for a chip's ✕: the scroll would slide it from under the pointer
	// before the press lifts, and the click would miss it (or land on the
	// next chip's).
	if ((e.target as HTMLElement).closest('[data-rest-remove], [aria-label^="Remove "]')) return;
	const td = (e.target as HTMLElement).closest('td');
	const viewport = td?.closest<HTMLElement>('[data-slot=scroll-area-viewport]');
	if (!td || !viewport) return;
	const r = td.getBoundingClientRect();
	const v = viewport.getBoundingClientRect();
	// Clear of the edge fade too, on a side the table can still scroll to:
	// a cell under the fade reads as out of view.
	const fade = parseFloat(getComputedStyle(viewport).getPropertyValue('--scroll-fade-size')) || 48;
	const max = viewport.scrollWidth - viewport.clientWidth;
	const left = v.left + (viewport.scrollLeft > 0 ? fade : 0);
	const right = v.right - (viewport.scrollLeft < max - 1 ? fade : 0);
	let delta = 0;
	if (r.left < left) delta = r.left - left;
	else if (r.right > right) delta = Math.min(r.right - right, r.left - left);
	if (!delta) return;
	viewport.dataset.revealedAt = String(performance.now());
	viewport.scrollLeft = Math.max(0, Math.min(max, viewport.scrollLeft + delta));
}

/** A click in an editable cell that missed its editor (the room a taller
 *  row leaves under it, or its padding) presses the editor itself: a
 *  field takes focus with the caret at the end, a trigger (or a
 *  combobox's field) gets the press sequence a real click on it would,
 *  so every menu, list and calendar opens however its primitive listens
 *  (pointerdown or click). */
const CELL_EDITOR_TARGETS = [
	'textarea',
	'input:not([type=hidden]):not([tabindex="-1"])',
	'[role=textbox]',
	'[role=combobox]',
	'[aria-haspopup]',
	'button',
];
export function pressCellEditor(e: MouseEvent & { currentTarget: EventTarget & HTMLElement }) {
	const target = e.target as Element;
	if (e.button !== 0 || e.defaultPrevented) return;
	if (
		target.closest(
			'input, textarea, button, a[href], [role=textbox], [role=combobox], [role=checkbox], [aria-haspopup]',
		)
	)
		return;
	// A raised field or an open popup already has the cell's attention.
	if (e.currentTarget.querySelector('[data-cell-expanded]')) return;
	// An editor that takes the click on its own box (a link's "beside the
	// text") hears it there.
	if (target.closest('[data-cell-editor]')) return;
	const own = e.currentTarget.querySelector<HTMLElement>('[data-cell-editor]');
	if (own) {
		e.preventDefault();
		own.click();
		return;
	}
	const field = firstEditorTarget(e.currentTarget);
	if (!field) return;
	e.preventDefault();
	pressField(field);
}

/** The control a cell's editor is worked through: its field, else its
 *  trigger. */
export function firstEditorTarget(root: Element | null) {
	if (!root) return null;
	for (const selector of CELL_EDITOR_TARGETS) {
		const field = root.querySelector<HTMLElement>(selector);
		if (field) return field;
	}
	return null;
}

/** Presses an editor's control as a real click on it would. */
export function pressField(field: HTMLElement) {
	// Checked inline (not through a const) so TypeScript narrows `field`.
	if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
		field.focus();
		const end = field.value.length;
		field.setSelectionRange?.(end, end);
		// A combobox's field (number, tags) goes on to open its list.
		if (field.getAttribute('role') !== 'combobox') return;
	}
	const r = field.getBoundingClientRect();
	const at = {
		bubbles: true,
		cancelable: true,
		composed: true,
		button: 0,
		clientX: r.left + r.width / 2,
		clientY: r.top + r.height / 2,
	};
	field.dispatchEvent(
		new globalThis.PointerEvent('pointerdown', { ...at, pointerType: 'mouse', isPrimary: true }),
	);
	field.dispatchEvent(new globalThis.MouseEvent('mousedown', at));
	field.focus();
	field.dispatchEvent(
		new globalThis.PointerEvent('pointerup', { ...at, pointerType: 'mouse', isPrimary: true }),
	);
	field.dispatchEvent(new globalThis.MouseEvent('mouseup', at));
	field.dispatchEvent(new globalThis.MouseEvent('click', at));
}

// ── One-line text editors ──

/** The widest a raised cell editor grows; longer text wraps inside it. */
export const EXPANDED_MAX = 400;

let measureCtx: CanvasRenderingContext2D | null | undefined;

/** The width of a value on one line, in the field's own font. */
export function textWidth(el: HTMLElement, text: string) {
	if (measureCtx === undefined) measureCtx = document.createElement('canvas').getContext('2d');
	if (!measureCtx) return 0;
	const cs = getComputedStyle(el);
	measureCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
	return measureCtx.measureText(text).width;
}

/** How a tags cell fits its chips, for the editor and its stand-in. */
export function tagsFit(wrap: boolean) {
	return cn(
		// One line of chips, as tall as the row: chips past the cell's edge
		// are cut, not wrapped, and the row can't be scrolled by hand (a
		// cell that scrolls inside a table that scrolls caught the wheel).
		// Hidden, not clipped: the field still brings its caret into view
		// while it is typed in. In a column that wraps its text
		// (`lines: "wrap"`), the chips wrap too and the row grows with them,
		// like its text.
		!wrap && '[&_.flex-wrap]:flex-nowrap [&_.flex-wrap]:overflow-x-hidden',
		// On one line, a chip cut at the cell's edge fades out over its last
		// 16px, as truncated text ends in an ellipsis.
		!wrap &&
			'[&_.flex-wrap]:[mask-image:linear-gradient(to_right,black_calc(100%-16px),transparent)]',
		'[&_[aria-label=Open]]:hidden',
	);
}

export const REST_CHIP_RADIUS = {
	pill: 'rounded-full',
	rounded: 'rounded-md',
	sharp: 'rounded-[1px]',
};

// ── Filter chips ─────────────────────────────────────────

/** What a revealed row tells the items in it as they mount. */
export interface RowRevealContextValue {
	/** The item mounts with its row, not into a row already there. */
	withRow: () => boolean;
	/** The page's first render: the row and its items are simply there. */
	still: () => boolean;
}
const RowRevealContext = Symbol('RowRevealContext');
export const setRowRevealContext = (value: RowRevealContextValue) =>
	setContext(RowRevealContext, value);
export const useRowRevealContext = () =>
	getContext<RowRevealContextValue | undefined>(RowRevealContext) ?? null;
/** How long a new item's own popup should wait: until the item is in.
 *  Svelte: a getter. */
const RevealWaitContext = Symbol('RevealWaitContext');
export const setRevealWait = (wait: () => number) => setContext(RevealWaitContext, wait);
export const useRevealWait = () =>
	getContext<(() => number) | undefined>(RevealWaitContext) ?? (() => 0);

// An item coming in: the library's enter (fade, a touch of blur clearing,
// a slight scale up from its leading edge).
export const ITEM_SHOWN = { opacity: 1, scale: 1, filter: 'blur(0px)' };
export const ITEM_HIDDEN = { opacity: 0, scale: 0.96, filter: 'blur(4px)' };
// Items that arrive with their row come in left to right, 40ms apart, the
// last ones together: five take no longer than three.
export const ITEM_STAGGER = 0.04;
export const ITEM_STAGGER_CAP = 0.08;
// Items that arrive with their row wait for it to open most of the way:
// the row is not clipped, and an item showing sooner sat over the table's
// header while that was still sliding out from under it. (Clipped
// instead, the items were cut off by the row's edge as they came in.)
export const ITEM_ROW_WAIT = 0.06;
// A new item's popup opens once the item has landed.
export const ITEM_POPUP_WAIT = 150;

// A chip's field: the chip's own text on no fill, so the chip reads as one
// phrase ("Name contains ada").
export const CHIP_FIELD =
	'min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';

/** Ranges a date filter offers beside its calendar, ending today. Made
 *  when the chip renders (a chip only exists after a click, so never on
 *  the server). */
export function datePresets() {
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const back = (days: number) =>
		new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
	return [
		{ label: 'Today', range: { from: today, to: today } },
		{ label: 'Last 7 days', range: { from: back(6), to: today } },
		{ label: 'Last 30 days', range: { from: back(29), to: today } },
		{
			label: 'This month',
			range: { from: new Date(today.getFullYear(), today.getMonth(), 1), to: today },
		},
		{
			label: 'Last 3 months',
			range: {
				from: new Date(today.getFullYear(), today.getMonth() - 3, today.getDate()),
				to: today,
			},
		},
		{ label: 'This year', range: { from: new Date(today.getFullYear(), 0, 1), to: today } },
	];
}

export type { ColumnDef, TableState } from '@tanstack/table-core';
