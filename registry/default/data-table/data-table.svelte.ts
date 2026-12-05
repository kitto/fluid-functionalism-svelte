// Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (hooks and helpers)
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
import type { Snippet } from 'svelte';
import { untrack } from 'svelte';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { BadgeColor } from '#lib/components/ui/badge/index.js';
import { createSvelteTable } from './create-table.svelte.js';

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
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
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
				else
					table.setState((state) => ({ ...state, columnSizing: clamp(state.columnSizing) }));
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
	let filterRequest = $state.raw<{ id: string; n: number } | null>(null);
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
			chipsMounted += mounted ? 1 : -1;
		},
		get filtersHidden() {
			return filtersHidden;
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
	filterRequest: { id: string; n: number } | null;
	/** @internal DataTableFilterChips counts itself here. */
	_registerChips: (mounted: boolean) => void;
	/** Whether the chips row is tucked away while filters are set (the
	 *  DataTableFilters button toggles it). The filters still apply. */
	filtersHidden: boolean;
	setFiltersHidden: (hidden: boolean) => void;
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
	return [
		...rest.slice(0, index),
		...data.filter((item) => moved.has(item)),
		...rest.slice(index),
	];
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
				isData(id) &&
				!right.has(id) &&
				byId.get(id)?.getIsVisible() &&
				byId.get(id)?.getCanPin(),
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

export type { ColumnDef, TableState } from '@tanstack/table-core';
