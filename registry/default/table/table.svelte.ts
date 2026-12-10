// Ported from mickadesign/fluid-functionalism registry/default/table.tsx @ d26eb157 (types, context)
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes, HTMLTdAttributes, HTMLThAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { FluidHoverActiveStore } from '#lib/hooks/use-fluid-hover.svelte.js';

// ---------------------------------------------------------------------------
// Table is a plain HTML table with one fluid hover highlight drawn behind all
// of it. Body rows opt in by passing `index`; header rows leave it out, so
// they never light up. On the lit row the borders around it fade out and its
// text lifts from muted to foreground, so the highlight reads as one clean
// pill instead of a band crossed by rules.
// ---------------------------------------------------------------------------

// ── Context ──────────────────────────────────────────────

export interface TableContextValue {
	// Svelte: `owner` is the leaving element on unregistration (see use-fluid-hover).
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	/** Read per row, so a highlight change re-renders only the rows whose
	 *  borders or text change, not the whole table. */
	activeStore: FluidHoverActiveStore;
	/** Selected body rows: their borders, and the border above a run, step
	 *  aside so a merged selection reads as one block. */
	readonly selected: ReadonlySet<number>;
	/** Header cells with a hoverIndex join their own fluid hover scope. */
	registerHead: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
}

// Svelte: a context key and get/set helpers in place of createContext.
const TableContext = Symbol('TableContext');

export function setTableContext(value: TableContextValue) {
	return setContext(TableContext, value);
}

export function useTableContext(): TableContextValue | undefined {
	return getContext<TableContextValue | undefined>(TableContext);
}

// ── Table ────────────────────────────────────────────────

export interface TableProps extends HTMLAttributes<HTMLTableElement> {
	children: Snippet;
	/** Pins the table's rows to one step of the size ladder (default 36px,
	 *  compact 28px). Omitted, it follows the surrounding SizeProvider. */
	size?: SizeVariant;
	/** Selected body rows, by `index`. Contiguous ones share one merged
	 *  background, drawn like CheckboxGroup's, under the hover highlight. */
	selectedIndices?: readonly number[];
	/** Change it in the render that reorders rows without animating them
	 *  (rows opened or closed above): the selection fill and the hover
	 *  highlight jump with the rows for that one commit instead of springing
	 *  after them. */
	snapKey?: string | number;
	/** Hides the header cells' fluid hover highlight, e.g. while a header
	 *  is dragged. */
	hideHeadHighlight?: boolean;
	/** The header cell (its `hoverIndex`) holding an open popup, such as a
	 *  column menu: its fill stays on it, pressed, wherever the pointer
	 *  goes, as a button stays pressed while its menu is open. */
	heldHeadIndex?: number | null;
	/** A mark that rides the row highlight, for the body row at `index`:
	 *  drawn inside the fill, so it glides from row to row with it.
	 *  Svelte: a snippet taking the index, for upstream's render function. */
	hoverMarker?: Snippet<[index: number]>;
	/** The row highlight's live box on every frame it moves (`y` and
	 *  `height` from the table's top, and its opacity), to draw along with
	 *  it. Write to the DOM in it; don't set state. */
	onHighlightFrame?: (box: { y: number; height: number; opacity: number }) => void;
	/** Elements that get a live copy of the selection fills, in the table's
	 *  own coordinates (place each one over the table's top left corner):
	 *  for drawing the selection again where something opaque covers it,
	 *  with the same merges and splits, frame for frame. */
	selectionMirrors?: readonly (HTMLElement | null)[];
	/** The selection fill follows on the fast spring: on while the
	 *  selection tracks the pointer, as in a drag down the boxes. */
	fastSelection?: boolean;
	ref?: HTMLTableElement | null;
}

export const NO_SELECTION: readonly number[] = [];

/** Dispatched (bubbling) from a row to move the table's highlight onto it. */
export const TABLE_HIGHLIGHT_EVENT = 'fluid-table-highlight';

export type TableSectionProps = HTMLAttributes<HTMLTableSectionElement> & {
	ref?: HTMLTableSectionElement | null;
};

// ── TableRow ─────────────────────────────────────────────

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
	index?: number;
	/** A header row keeps its rule when the first body row is selected. For
	 *  a header that stays put over scrolling rows: its rule is the bar's
	 *  own edge, and each sticky cell repainting it on every selection
	 *  change showed, cell by cell. */
	keepRule?: boolean;
	ref?: HTMLTableRowElement | null;
}

// ── TableHead ────────────────────────────────────────────

export interface TableHeadProps extends HTMLThAttributes {
	/** Joins the header row's fluid hover: give each header cell that acts
	 *  (sorts, moves) its position. */
	hoverIndex?: number;
	ref?: HTMLTableCellElement | null;
}

export type TableCellProps = HTMLTdAttributes & { ref?: HTMLTableCellElement | null };

// ── TableEmpty ───────────────────────────────────────────

export interface TableEmptyProps extends Omit<HTMLAttributes<HTMLTableRowElement>, 'title'> {
	/** How many columns the message spans: the table's column count. */
	columns: number;
	/** One short line saying what belongs here. */
	title?: string | Snippet;
	/** One line on how rows get here. */
	description?: string | Snippet;
	/** The control that creates the first row, e.g. a Button. */
	action?: Snippet;
	/** The height to hold, in body rows, so filling the table doesn't shift
	 *  what sits under it. Default 3. */
	rows?: number;
	ref?: HTMLTableRowElement | null;
}
