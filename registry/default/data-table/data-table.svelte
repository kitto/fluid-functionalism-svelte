<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (DataTable) -->
<script lang="ts" module>
	import type { Row, Table as TanStackTable } from '@tanstack/table-core';
	import type { SizeVariant } from '#lib/size-context/index.js';
	import type { DataTableCellEdit, DataTableEmpty, DataTableRowMove } from './data-table.svelte.js';

	export interface DataTableProps<TData> {
		table: TanStackTable<TData>;
		/** Pins every row to one step of the size ladder (36px or 28px). Omitted,
		 *  rows follow the surrounding SizeProvider. */
		size?: SizeVariant;
		/** What the body says with no rows. Defaults to "No results"; with
		 *  column filters set, the description and action you leave out say
		 *  "Remove a filter to see more." and offer Clear filter(s). */
		empty?: DataTableEmpty;
		/** Makes body rows clickable. Clicks on a control inside the row (the
		 *  selection box, a row menu) don't count. The rows also become one tab
		 *  stop: ↑ / ↓ and Home / End move between them, Enter or Space opens
		 *  one. */
		onRowClick?: (row: Row<TData>) => void;
		/** Whether the row under the pointer takes the gliding hover fill.
		 *  Unset, it follows the table: on where a row answers a click (it
		 *  opens, selects, has a menu, moves, opens sub-rows, or its cells
		 *  edit), off on a table that is only read, where a fill would promise
		 *  a click that does nothing. The header keeps its own. */
		rowHover?: boolean;
		/** Adds a handle on each header's right edge: drag it, or focus it and
		 *  press ← / →, to set the column's width. Columns start at the widths the
		 *  table lays out on its own (or their `size`); the last resizable one takes the
		 *  rest, and a table wider than its box scrolls sideways (following a
		 *  column dragged past its edge). No column drags narrower than 64px (or
		 *  its width, if it starts narrower). Double-click a
		 *  handle to let its column share the free width again. */
		resizeColumns?: boolean;
		/** Lets data columns be dragged by their header to a new place, or moved
		 *  with Alt + ← / → from a focused header. The selection and action
		 *  columns stay where they are. */
		reorderColumns?: boolean;
		/** Where cell content sits in its row. `"auto"` puts it along the top
		 *  while a visible column runs to more than one line (`lines: 2`,
		 *  `"wrap"`, or wrapped from the Columns menu), centered otherwise.
		 *  @default "auto" */
		cellAlign?: 'auto' | 'center' | 'top';
		/** Shows a page of skeleton rows while the data loads (rows the size of
		 *  real ones, so nothing shifts when it lands). Set it back to false with
		 *  the data in place: each skeleton fades out as its cell fades in. Uses
		 *  @fluid/reveal's skeleton timing: data under 160ms never shows one. */
		loading?: boolean;
		/** How many skeleton rows to show. @default the page size */
		loadingRows?: number;
		/** Fills the height of a flex column parent: the table's box takes the
		 *  room left (min-h-0 flex-1), scrolls both ways, and its header row
		 *  sticks to the top. For a table in a fixed-height panel, with the
		 *  search above and the pagination below staying in view. */
		fill?: boolean;
		/** Turns on the editors of columns with `meta.editor`, and receives each
		 *  change as it's made (a keystroke, a pick). While an editor has focus
		 *  or an open popup, the rows hold their order, so a sorted column
		 *  doesn't move the row from under you; they settle into place once
		 *  focus leaves the table's editors. Escape only takes focus out of an
		 *  editor (an open list or calendar closes first); what was typed
		 *  stays. */
		onCellEdit?: (edit: DataTableCellEdit<TData>) => void;
		/** ⌘Z / Ctrl+Z while focus is in the table (a field being edited keeps
		 *  its own undo). Pair with useUndoableRows. */
		onUndo?: () => void;
		/** ⇧⌘Z / Ctrl+Shift+Z / Ctrl+Y while focus is in the table. */
		onRedo?: () => void;
		/** Lets rows be dragged to a new place by the handle `rowHandleColumn()`
		 *  adds, or moved with Alt + ↑ / ↓ from a focused row. Dragging a
		 *  selected row carries the page's other selected rows with it. The
		 *  table only reports the move: write the new order to your data
		 *  (`moveRows(data, move)` does it). While a column is sorted the sort
		 *  decides the order, so a drop or the keys open a dialog asking to
		 *  remove it first; confirmed, a dropped row lands beside its target. */
		onRowReorder?: (move: DataTableRowMove<TData>) => void;
		class?: string;
	}

	// The table last clicked or focused, for the page-level undo keys.
	let lastUsedTable: HTMLElement | null = null;

	/** Moves a node into `target` for as long as it is mounted (createPortal). */
	const portal = (target: HTMLElement) => (node: HTMLElement) => {
		target.appendChild(node);
		return () => node.remove();
	};
</script>

<script lang="ts" generics="TData">
	import { flushSync, untrack } from 'svelte';
	import { animate } from 'motion';
	import type { Column } from '@tanstack/table-core';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		Dialog,
		DialogClose,
		DialogContent,
		DialogDescription,
		DialogFooter,
		DialogHeader,
		DialogTitle,
	} from '#lib/components/ui/dialog/index.js';
	import {
		ContextMenu,
		ContextMenuContent,
		ContextMenuTrigger,
	} from '#lib/components/ui/context-menu/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import {
		Table,
		TableBody,
		TableCell,
		TableEmpty,
		TableHead,
		TableHeader,
		TableRow,
		TABLE_HIGHLIGHT_EVENT,
	} from '#lib/components/ui/table/index.js';
	import FlexRender from './flex-render.svelte';
	import DataTableBodyRow from './data-table-body-row.svelte';
	import DataTableColumnHeader from './data-table-column-header.svelte';
	import HeaderLabel from './header-label.svelte';
	import ResizeHandle from './resize-handle.svelte';
	import PinLayers from './pin-layers.svelte';
	import CellSkeleton from './cell-skeleton.svelte';
	import HandleMarker from './handle-marker.svelte';
	import SelectMarker from './select-marker.svelte';
	import PinnedMarkers from './pinned-markers.svelte';
	import {
		ACTIONS_COMPACT_TRIM,
		DRAG_THRESHOLD,
		EDGE_SCROLL_BAND,
		EDGE_SCROLL_MAX_DT,
		EDGE_SCROLL_SPEED,
		GHOST_BLOCK,
		HANDLE_WIDTH,
		MIN_COLUMN_WIDTH,
		NATURAL_CAP,
		PIN_CSS,
		PIN_RADIUS,
		PRESS_RADIUS,
		PRESS_RADIUS_PINNED,
		ROW_BATCH,
		SWAP_MS,
		canReorder,
		dragSelectListeners,
		headerWidth,
		linesOf,
		moveColumn,
		ownSize,
		pinProps,
		revealRow,
		selectAllRows,
		selectionAnchors,
		setEditContext,
		setHeaderMenuContext,
		textWidth,
		type DataTableExtras,
		type EditContextValue,
		type PinInfo,
	} from './data-table.svelte.js';

	let {
		table,
		size,
		empty,
		onRowClick,
		resizeColumns = false,
		reorderColumns = false,
		cellAlign = 'auto',
		fill = false,
		loading = false,
		loadingRows,
		onCellEdit,
		onUndo,
		onRedo,
		onRowReorder,
		rowHover,
		class: className,
	}: DataTableProps<TData> = $props();

	const extras = $derived(table as TanStackTable<TData> & Partial<DataTableExtras>);

	// While a cell is being edited the rows hold the order they had when the
	// editing began (each one read fresh, so edits still show); the sort,
	// search and paging catch up once focus leaves the editors.
	let heldOrder = $state.raw<string[] | null>(null);
	const liveRows = $derived(table.getRowModel().rows);
	const rows = $derived(
		heldOrder
			? heldOrder.flatMap((id) => {
					const row = table.getCoreRowModel().rowsById[id];
					return row ? [row] : [];
				})
			: liveRows,
	);
	// A long page mounts in steps: the rows already on screen stay, and of
	// the ones that are new (another page, other data, a first load) a
	// screenful goes in at once and the rest right after, a batch at a time,
	// each in a transition. A hundred rows mounted in one commit held the
	// page still for most of a second, nearly all of it layout. A sort, a
	// search or an edit brings no new rows, so nothing is ever held back
	// from those.
	let mounted = $state.raw<ReadonlySet<string>>(new Set());
	const drawn = $derived.by(() => {
		if (rows.length <= ROW_BATCH) return rows;
		let fresh = 0;
		return rows.filter((row) => mounted.has(row.id) || fresh++ < ROW_BATCH);
	});
	const drawnKey = $derived(
		drawn.length === rows.length ? '' : drawn.map((row) => row.id).join('\n'),
	);
	$effect(() => {
		void drawnKey;
		const count = rows.length;
		const busy = loading;
		// What is drawn now counts as mounted for the next step; once every
		// row is in, there is nothing left to step through.
		// Svelte: after a task, for upstream's transition, so each batch paints first.
		const ids = count <= ROW_BATCH || busy ? null : untrack(() => drawn.map((row) => row.id));
		const id = setTimeout(() => {
			const old = untrack(() => mounted);
			mounted =
				ids === null
					? old.size === 0
						? old
						: new Set()
					: ids.length === old.size && ids.every((id) => old.has(id))
						? old
						: new Set(ids);
		});
		return () => clearTimeout(id);
	});
	const visible = $derived(table.getVisibleLeafColumns());
	const columnCount = $derived(visible.length);
	const filterCount = $derived(table.getState().columnFilters.length);
	// The last resizable column takes whatever width is left, so fixed
	// columns after it (a row menu) keep theirs.
	// Taller rows read best from the top line down.
	const alignTop = $derived(
		cellAlign === 'top' ||
			(cellAlign === 'auto' &&
				visible.some((c) => {
					const l = linesOf(table, c);
					return l === 2 || l === 'wrap';
				})),
	);
	const flexId = $derived([...visible].reverse().find((c) => c.getCanResize())?.id);
	// What a body row's cells depend on beyond the row itself: the visible
	// columns in order and how each fits its text.
	// (A header icon counts too: it widens the header, so the widths are
	// measured again.)
	const layoutKey = $derived(
		visible
			.map((c) => `${c.id}:${linesOf(table, c) ?? ''}:${c.columnDef.meta?.icon ? 'i' : ''}`)
			.join('|'),
	);
	// An empty body holds a page's worth of rows (as many as were showing
	// before the filter emptied it), so the pagination under the table stays
	// put while a filter runs dry.
	const heldRows = $derived(
		Math.max(
			1,
			Math.min(table.getState().pagination.pageSize, table.getPreFilteredRowModel().rows.length),
		),
	);

	// Loading → loaded: for one fade, the real rows keep the skeletons in
	// their cells (see the body). Tracked before the DOM updates, from the
	// previous value, so the first loaded frame already has them.
	let swapping = $state(false);
	let prevLoading = untrack(() => loading);
	$effect.pre(() => {
		const now = loading;
		if (now === prevLoading) return;
		prevLoading = now;
		swapping = !now;
	});
	$effect(() => {
		if (!swapping) return;
		const id = setTimeout(() => (swapping = false), SWAP_MS);
		return () => clearTimeout(id);
	});
	const skeletonRows = $derived(loadingRows ?? table.getState().pagination.pageSize);

	// The header being dragged, and where it would land.
	let drag = $state.raw<{ id: string; refId: string; place: 'before' | 'after' } | null>(null);
	let headRowRef = $state<HTMLTableRowElement | null>(null);
	const sizeClasses = useSize(() => size);
	const shape = useShape();
	// A copy of the dragged header that follows the pointer at 80%, as a
	// dragged row's copy does: the column it left, header and cells, stays
	// in place, stepped back. Its position is written straight to the
	// element, so a drag doesn't re-render the table on every move, only
	// when the landing spot changes.
	let ghost = $state.raw<{
		id: string;
		top: number;
		left: number;
		width: number;
		height: number;
		/** The column's height in view: the drop line runs down it. */
		column: number;
	} | null>(null);
	let ghostRef = $state<HTMLDivElement | null>(null);
	let columnLineRef = $state<HTMLDivElement | null>(null);

	const dropTarget = (x: number, id: string) => {
		const heads = Array.from(
			headRowRef?.querySelectorAll<HTMLElement>('th[data-reorderable]') ?? [],
		);
		const before = heads.find((th) => {
			const r = th.getBoundingClientRect();
			return x < r.left + r.width / 2;
		});
		const ref = before ?? heads[heads.length - 1];
		const refId = ref?.dataset.columnId ?? id;
		return { id, refId, place: before ? ('before' as const) : ('after' as const) };
	};

	// Layout changes animate (FLIP): a reorder, a column shown or hidden, a
	// change to how text wraps. Whatever makes the change first calls
	// `captureLayout()` (moveColumn here; the Columns menu and Wrap text via
	// useDataTable), which records each header's left edge (offsetLeft,
	// which ignores transforms), each row's top and the box's height. The
	// commit that follows plays the difference: moved headers and cells slide
	// to 0 on spring.moderate, a column that just appeared fades in, rows
	// slide to their new tops, and the box springs between heights so the
	// pagination under it glides. Nothing is measured on other renders.
	const reduceMotion = useReducedMotion();
	// The scroll box. Expanding a preview (or any remount) gives the table a
	// new one, and the effects that listen to it follow.
	let wrapEl = $state<HTMLDivElement | null>(null);
	const wrap = () => untrack(() => wrapEl);
	// The rows still to mount (see `drawn`) hold their place: a spacer under
	// the ones drawn, as tall as the rest will be at the height the drawn
	// ones average. Without it the table grew a batch at a time, and the
	// page under it, its scrollbar and the pagination jumped with each one.
	const pendingRows = $derived(rows.length - drawn.length);
	let rowHeight = $state(0);
	let snapshot: {
		lefts: Map<string, number>;
		tops: Map<string, number>;
		height: number;
		/** The row under the highlight when the layout was read. */
		lit: string | null;
		/** A column let go of after a drag: where its ghost was, so it lands
		 *  from there and not from the slot it left. */
		dropped?: { id: string; left: number };
	} | null = null;
	const captureLayout = () => {
		const box = wrap();
		if (!box || reduceMotion()) return;
		const lefts = new Map<string, number>();
		box.querySelectorAll<HTMLElement>('thead th[data-column-id]').forEach((th) => {
			lefts.set(th.dataset.columnId!, th.offsetLeft);
		});
		const tops = new Map<string, number>();
		box.querySelectorAll<HTMLElement>('tbody tr[data-row-id]').forEach((tr) => {
			tops.set(tr.dataset.rowId!, tr.offsetTop);
		});
		const lit =
			box.querySelector<HTMLElement>('tbody tr.is-active[data-row-id]')?.dataset.rowId ?? null;
		snapshot = { lefts, tops, height: box.offsetHeight, lit };
	};
	// Parts outside the table (the Columns menu) reach it through the table.
	// Undo keys from the page too: a row menu, the selection bar or a toast
	// can hand focus back to the page after an action, and ⌘Z should still
	// take it back. Only the table used last answers, and only while nothing
	// else holds focus (a field keeps its own undo).
	const hasUndo = $derived(!!(onUndo || onRedo));
	$effect(() => {
		const root = wrapEl;
		if (!hasUndo || !root) return;
		const use = (e: Event) => {
			const target = e.target as Element | null;
			// The table stays the one in use until another is: its menus, the
			// selection bar and a toast's Undo all live outside its box.
			if (target && root.contains(target)) lastUsedTable = root;
		};
		const onKey = (e: KeyboardEvent) => {
			if (lastUsedTable !== root || e.defaultPrevented) return;
			if (document.activeElement && document.activeElement !== document.body) return;
			const mod = e.metaKey || e.ctrlKey;
			if (!mod || e.altKey) return;
			const letter = e.key.toLowerCase();
			if (
				((letter === 'z' && e.shiftKey) || (letter === 'y' && e.ctrlKey && !e.metaKey)) &&
				onRedo
			) {
				e.preventDefault();
				onRedo();
			} else if (letter === 'z' && !e.shiftKey && onUndo) {
				e.preventDefault();
				onUndo();
			}
		};
		document.addEventListener('pointerdown', use, true);
		document.addEventListener('focusin', use, true);
		document.addEventListener('keydown', onKey);
		return () => {
			document.removeEventListener('pointerdown', use, true);
			document.removeEventListener('focusin', use, true);
			document.removeEventListener('keydown', onKey);
			if (lastUsedTable === root) lastUsedTable = null;
		};
	});
	// Filled, the header's hairline shows once the rows have scrolled: the
	// viewport marks the root, without a re-render on every scroll.
	$effect(() => {
		const root = wrapEl;
		const viewport = root?.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
		if (!fill || !root || !viewport) return;
		const mark = () => {
			root.toggleAttribute('data-scrolled', viewport.scrollTop > 0);
			// More rows under the box's bottom edge: its fade and hairline show.
			root.toggleAttribute(
				'data-more-below',
				viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop > 0.5,
			);
		};
		mark();
		viewport.addEventListener('scroll', mark, { passive: true });
		// The rows or the box changing height moves the end too.
		const observer = new ResizeObserver(mark);
		observer.observe(viewport);
		const tableNode = viewport.querySelector('table');
		if (tableNode) observer.observe(tableNode);
		return () => {
			viewport.removeEventListener('scroll', mark);
			observer.disconnect();
			root.removeAttribute('data-scrolled');
			root.removeAttribute('data-more-below');
		};
	});

	// Opening and closing sub-rows, in 120ms. The layout changes at once,
	// with the selection fill and the highlight (Table snaps them on a new
	// snapKey), and then plays from where things were: the rows below slide
	// to their new places, uncovering the rows that appear and covering the
	// rows that went (a copy of them, left where they were). The fills under
	// the rows that slide take the same offset, as `translate`, apart from
	// the transform their own animation writes: sliding the rows alone left
	// the fills, keyed by position, a row's height away from them.
	let expandTick = $state(0);
	let expandFrom: {
		tops: Map<string, number>;
		height: number;
		/** A copy of the rows a close removes, and where they were. */
		ghost: HTMLElement | null;
	} | null = null;
	// The copy still on the page from the last close, if its 120ms aren't up.
	let liveGhost: HTMLElement | null = null;
	const toggleExpanded = (row: Row<unknown>, open?: boolean) => {
		// A second toggle inside those 120ms: the old copy goes now, or it
		// would fade over the rows about to be uncovered in its place.
		liveGhost?.remove();
		liveGhost = null;
		const box = wrap();
		const tableNode = box?.querySelector<HTMLTableElement>('table');
		if (box && tableNode && !reduceMotion()) {
			const tops = new Map<string, number>();
			const trs = Array.from(box.querySelectorAll<HTMLElement>('tbody tr[data-row-id]'));
			trs.forEach((tr) => tops.set(tr.dataset.rowId!, tr.offsetTop));
			let copyOf: HTMLElement | null = null;
			const closing = row.getIsExpanded() && open !== true;
			const all = rows;
			const at = all.findIndex((r) => r.id === row.id);
			if (closing && at !== -1) {
				// The rows under it, at any depth: what the close takes away.
				const going: HTMLElement[] = [];
				for (let i = at + 1; i < all.length && all[i].depth > row.depth; i++) {
					const tr = trs.find((el) => el.dataset.rowId === all[i].id);
					if (tr) going.push(tr);
				}
				const host = tableNode.parentElement;
				if (going.length && host) {
					const copy = tableNode.cloneNode(false) as HTMLTableElement;
					copy.removeAttribute('id');
					// Out of the tab order and the accessibility tree, ids and all.
					copy.inert = true;
					copy.style.cssText = `position:absolute;left:0;top:${going[0].getBoundingClientRect().top - host.getBoundingClientRect().top}px;width:${tableNode.offsetWidth}px;table-layout:fixed;pointer-events:none;margin:0`;
					// The copy has no header row to take its columns' widths from:
					// a col per cell holds each to the width it has in the table.
					// (Widths set on the copied cells lost to the cells' own
					// classes, and the copy's columns landed out of line.)
					const cols = document.createElement('colgroup');
					Array.from(going[0].children).forEach((cell) => {
						const col = document.createElement('col');
						col.style.width = `${(cell as HTMLElement).offsetWidth}px`;
						cols.append(col);
					});
					const body = document.createElement('tbody');
					for (const tr of going) {
						const clone = tr.cloneNode(true) as HTMLElement;
						clone.classList.remove('is-active');
						clone.removeAttribute('data-row-id');
						body.append(clone);
					}
					copy.append(cols, body);
					copyOf = copy;
				}
			}
			expandFrom = { tops, height: box.offsetHeight, ghost: copyOf };
		}
		expandTick += 1;
		row.toggleExpanded(open);
	};
	$effect(() => {
		void expandTick;
		const from = expandFrom;
		const box = wrap();
		if (!from || !box) return;
		expandFrom = null;
		const slide = { duration: 120, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' };
		let shift = 0;
		let boundary = Infinity;
		const fresh: HTMLElement[] = [];
		// Read every row first, then write: an animation started between two
		// reads makes the next read lay the table out again, once per row.
		const moved: { tr: HTMLElement; dy: number }[] = [];
		box.querySelectorAll<HTMLElement>('tbody tr[data-row-id]').forEach((tr) => {
			const old = from.tops.get(tr.dataset.rowId!);
			if (old === undefined) {
				fresh.push(tr);
				return;
			}
			const dy = old - tr.offsetTop;
			if (!dy) return;
			shift = dy;
			boundary = Math.min(boundary, tr.getBoundingClientRect().top);
			moved.push({ tr, dy });
		});
		const reveal = fresh.map((tr) => ({ tr, top: tr.offsetTop, height: tr.offsetHeight }));
		const fills = shift
			? Array.from(box.querySelectorAll<HTMLElement>('[data-slot=selection-fill]')).filter(
					(el) => el.getBoundingClientRect().top >= boundary - 1,
				)
			: [];
		for (const { tr, dy } of moved)
			tr.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], slide);
		// The rows that appear are uncovered by the rows sliding down off
		// them, never under them: each is cut at the sliding rows' top edge,
		// on the slide's own clock (the keyframes are placed where that edge
		// reaches the row, and the easing is the slide's). Faded in under the
		// sliding rows instead, two rows' text showed through each other.
		if (reveal.length) {
			const top = reveal[0].top;
			const last = reveal[reveal.length - 1];
			const span = last.top + last.height - top;
			for (const row of reveal) {
				const start = Math.min(1, Math.max(0, (row.top - top) / span));
				const end = Math.min(1, Math.max(start, (row.top + row.height - top) / span));
				const frames = [
					{ clipPath: 'inset(0 0 100% 0)', opacity: 0, offset: 0 },
					...(start > 0 ? [{ clipPath: 'inset(0 0 100% 0)', opacity: 0, offset: start }] : []),
					...(end < 1 ? [{ clipPath: 'inset(0 0 0 0)', opacity: 1, offset: end }] : []),
					{ clipPath: 'inset(0 0 0 0)', opacity: 1, offset: 1 },
				];
				// On the cells: a table row takes no clip of its own.
				Array.from(row.tr.children).forEach((cell) => cell.animate(frames, slide));
			}
		}
		// The selection's fills (and their copies over the frozen columns)
		// under the rows that moved.
		for (const el of fills)
			el.animate([{ translate: `0 ${shift}px` }, { translate: '0 0' }], slide);
		const host = box.querySelector('table')?.parentElement;
		if (from.ghost && host) {
			const copy = from.ghost;
			host.append(copy);
			liveGhost = copy;
			// Covered from the bottom up by the rows sliding over it, the same
			// way: cut at their top edge as it fades, so its text never shows
			// through theirs.
			const gone = copy.animate(
				[
					{ clipPath: 'inset(0 0 0 0)', opacity: 1 },
					{ clipPath: 'inset(0 0 100% 0)', opacity: 0 },
				],
				{ ...slide, fill: 'forwards' },
			);
			const done = () => {
				copy.remove();
				if (liveGhost === copy) liveGhost = null;
				// The copy kept the scroll box as tall as before the close. With
				// it gone the box is shorter, and nothing else says so (no render,
				// no resize of the table itself): what rides the scroll (the
				// frozen columns' fills) is told here, or it sat off its row.
				placeFadeBands();
			};
			gone.finished.then(done, done);
		}
		// A filled box's height is its parent's; a free one follows the rows,
		// so what sits under the table (the pagination) glides with them.
		const height = box.offsetHeight;
		if (!untrack(() => fill) && from.height !== height)
			box.animate([{ height: `${from.height}px` }, { height: `${height}px` }], slide);
	});

	// Editors hold the row order while they have focus (see heldOrder). A
	// count, since the next editor takes focus before the last one lets go.
	// Each editor that lets go records the layout and catches the order up,
	// so its row glides to its sorted place as soon as you leave it, even
	// into another cell (which then holds the order from there).
	let holds = 0;
	// One context value for the table's life, reading the latest handlers.
	const editing: EditContextValue = {
		hold: () => {
			if (holds++ === 0) heldOrder = rows.map((r) => r.id);
		},
		release: () => {
			if (--holds > 0) {
				captureLayout();
				heldOrder = table.getRowModel().rows.map((r) => r.id);
				return;
			}
			holds = 0;
			captureLayout();
			heldOrder = null;
		},
		commit: (row, columnId, value) => onCellEdit?.({ row: row as Row<TData>, columnId, value }),
	};
	setEditContext(editing);

	$effect(() => {
		extras._registerLayout?.(captureLayout);
	});

	$effect(() => {
		void commitKey;
		// Every commit while rows are pending, and only then: the first one
		// reads rows in columns not yet sized (wrapped, tall), the next the
		// real ones.
		if (pendingRows <= 0) return;
		const trs = wrap()?.querySelectorAll<HTMLElement>('tbody tr[data-row-id]');
		if (!trs?.length) return;
		const first = trs[0];
		const last = trs[trs.length - 1];
		const average = (last.offsetTop + last.offsetHeight - first.offsetTop) / trs.length;
		const old = untrack(() => rowHeight);
		if (Math.abs(old - average) >= 0.5) rowHeight = average;
	});

	$effect(() => {
		void commitKey;
		const before = snapshot;
		const box = wrap();
		if (!before || !box) return;
		snapshot = null;
		box.querySelectorAll<HTMLElement>('th[data-column-id], td[data-column-id]').forEach((el) => {
			const id = el.dataset.columnId!;
			// A dropped column's header lands from where its copy was let go;
			// its cells never left their slot, so they travel from there.
			const old =
				before.dropped?.id === id && el.tagName === 'TH'
					? before.dropped.left
					: before.lefts.get(id);
			if (old === undefined) {
				animate(el, { opacity: [0, 1] }, spring.moderate).then(() => {
					el.style.opacity = '';
				});
				return;
			}
			const th = box.querySelector<HTMLElement>(`thead th[data-column-id="${CSS.escape(id)}"]`);
			const dx = th ? old - th.offsetLeft : 0;
			if (!dx) return;
			// One spring for all of it: the column landing and its neighbors
			// stepping aside read as one move.
			animate(el, { x: [dx, 0] }, spring.moderate).then(() => {
				el.style.transform = '';
			});
		});
		box.querySelectorAll<HTMLElement>('tbody tr[data-row-id]').forEach((tr) => {
			const old = before.tops.get(tr.dataset.rowId!);
			// A row that wasn't there (a sub-row just opened) fades in where it
			// lands while the rows below slide down to make room.
			if (old === undefined) {
				animate(tr, { opacity: [0, 1] }, spring.moderate).then(() => {
					tr.style.opacity = '';
				});
				return;
			}
			const dy = old - tr.offsetTop;
			if (!dy) return;
			const slide = animate(tr, { y: [dy, 0] }, spring.moderate);
			slide.then(() => {
				tr.style.transform = '';
			});
			// The highlight travels with its row. Left to its own spring it set
			// off a frame or two after the row and on a faster one, so the fill
			// ran ahead of the content it was under. For the slide it is held on
			// the row instead, frame by frame, with an offset (`translate`, apart
			// from the transform its own animation writes), and what follows the
			// highlight (the scroll fade's hover band, the frozen columns' fill)
			// takes the same offset.
			if (tr.dataset.rowId !== before.lit) return;
			let frame = 0;
			const riders = () => {
				const fills = [...box.querySelectorAll<HTMLElement>('[data-slot=fluid-hover-highlight]')];
				// The rows' fill is the table's width; a header's is one cell's.
				const fillEl = fills.sort((a, b) => b.offsetWidth - a.offsetWidth)[0];
				return {
					fill: fillEl,
					rest: [hoverFadeRef, pinHoverRef, bottomHoverRef, pinMarkerRef],
				};
			};
			const hold = () => {
				const { fill: fillEl, rest } = riders();
				if (fillEl) {
					// Under a scaled ancestor a rect is in screen pixels and the
					// offset in layout ones.
					const scale = tr.offsetHeight
						? tr.getBoundingClientRect().height / tr.offsetHeight || 1
						: 1;
					const now = parseFloat(fillEl.style.translate.split(' ')[1] ?? '') || 0;
					const home = fillEl.getBoundingClientRect().top / scale - now;
					const offset = `0px ${tr.getBoundingClientRect().top / scale - home}px`;
					fillEl.style.translate = offset;
					rest.forEach((el) => el && (el.style.translate = offset));
				}
				frame = requestAnimationFrame(hold);
			};
			hold();
			slide.then(() => {
				cancelAnimationFrame(frame);
				const { fill: fillEl, rest } = riders();
				[fillEl, ...rest].forEach((el) => el && (el.style.translate = ''));
			});
		});
		const height = box.offsetHeight;
		// A filled box's height is its parent's; only a free one springs.
		if (!untrack(() => fill) && before.height && before.height !== height) {
			animate(box, { height: [before.height, height] }, spring.moderate).then(() => {
				box.style.height = '';
			});
		}
	});

	// The carried header's copy: the cell as it looks right now (its icon,
	// its sort arrow), in a one-cell table with the real one's classes.
	const ghostId = $derived(ghost?.id);
	$effect(() => {
		const id = ghostId;
		const host = ghostRef?.querySelector<HTMLElement>('[data-column-ghost]');
		const source = wrap()?.querySelector('table');
		if (id === undefined || !host || !source) return;
		const head = source.querySelector<HTMLElement>(`thead th[data-column-id="${CSS.escape(id)}"]`);
		const from = head?.parentElement;
		if (!head || !from) return;
		const { width, height } = head.getBoundingClientRect();
		const copy = document.createElement('table');
		copy.className = source.className;
		copy.style.cssText = `table-layout:fixed;min-width:0;width:${width}px;--table-cell-py:${getComputedStyle(from).getPropertyValue('--table-cell-py')}`;
		const part = document.createElement('thead');
		const row = from.cloneNode(false) as HTMLElement;
		row.style.height = `${height}px`;
		const cell = head.cloneNode(true) as HTMLElement;
		cell.removeAttribute('data-dragging');
		// In the flow of its own table: a frozen cell's place and hairline
		// belong to the table it left.
		cell.style.cssText += `;box-sizing:border-box;position:relative;left:auto;right:auto;width:${width}px;min-width:${width}px;max-width:${width}px;--ff-pin:0`;
		row.append(cell);
		part.append(row);
		copy.append(part);
		host.replaceChildren(copy);
	});

	// A drag's window listeners, removed if the table goes away mid-drag.
	let dragCleanup: (() => void) | null = null;
	$effect(() => () => dragCleanup?.());

	const startDrag = (e: PointerEvent & { currentTarget: HTMLElement }, id: string) => {
		if (!e.currentTarget.contains(e.target as Node)) return;
		if (e.button !== 0 || (e.target as Element).closest('[data-resize-handle]')) return;
		const startX = e.clientX;
		const rect = e.currentTarget.getBoundingClientRect();
		let moved = false;
		let target: ReturnType<typeof dropTarget> | null = null;
		let lastX = startX;
		let lastDx = 0;
		let frame = 0;
		const viewport = wrap()?.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
		const scrolledAtStart = viewport?.scrollLeft ?? 0;
		const marked: HTMLElement[] = [];
		// Places the ghost for a pointer x and finds where it would land.
		const place = (clientX: number) => {
			// The ghost stays within the table's visible box: it stops at the left
			// and right edges.
			const box = wrap()?.getBoundingClientRect();
			let dx = clientX - startX;
			if (box) dx = Math.min(Math.max(dx, box.left - rect.left), box.right - rect.right);
			lastDx = dx;
			if (ghostRef) ghostRef.style.transform = `translateX(${dx}px)`;
			// The landing spot follows the pointer, not where the ghost stopped:
			// held at the left edge, a wide header's ghost never got its middle
			// past a narrower first column's, so nothing could be dropped first.
			const next = dropTarget(clientX, id);
			if (!target || next.refId !== target.refId || next.place !== target.place) drag = next;
			target = next;
			// The line where it would land, the column's height, as a row's
			// is the table's width.
			const line = columnLineRef;
			const ref = headRowRef?.querySelector<HTMLElement>(
				`th[data-column-id="${CSS.escape(next.refId)}"]`,
			);
			if (!line) return;
			const shown = !!ref && !!box && next.refId !== id;
			line.style.display = shown ? 'block' : 'none';
			if (!shown) return;
			const edge = ref.getBoundingClientRect();
			const x = next.place === 'before' ? edge.left : edge.right;
			// On the last pixel before the edge, where the resize line sits too,
			// and kept inside the table's box: past it the edge has scrolled away.
			line.style.left = `${Math.min(Math.max(Math.round(x) - 1, box.left), box.right - 1)}px`;
		};
		// Near an edge of a table that scrolls sideways, the table scrolls that
		// way, so a column can be carried to one that's out of view (narrow
		// screens). The closer to the edge, the faster, inside the same band the
		// edge fade uses; the landing spot is found again as columns slide by.
		let lastTime = 0;
		const edgeScroll = (now: number) => {
			frame = requestAnimationFrame(edgeScroll);
			const dt = lastTime ? Math.min(now - lastTime, EDGE_SCROLL_MAX_DT) : 16;
			lastTime = now;
			const box = wrap()?.getBoundingClientRect();
			if (!viewport || !box) return;
			const fromLeft = lastX - box.left;
			const fromRight = box.right - lastX;
			const pull = (d: number) =>
				Math.min(1, Math.max(0, (EDGE_SCROLL_BAND - d) / EDGE_SCROLL_BAND));
			const speed = (d: number) => Math.round((EDGE_SCROLL_SPEED * pull(d) * dt) / 1000);
			const step =
				fromLeft < EDGE_SCROLL_BAND
					? -speed(fromLeft)
					: fromRight < EDGE_SCROLL_BAND
						? speed(fromRight)
						: 0;
			if (!step) return;
			const before = viewport.scrollLeft;
			viewport.scrollLeft += step;
			if (viewport.scrollLeft !== before) place(lastX);
		};
		const onMove = (ev: PointerEvent) => {
			if (!moved && Math.abs(ev.clientX - startX) < DRAG_THRESHOLD) return;
			if (!moved) {
				moved = true;
				const box = wrap();
				const tableNode = box?.querySelector('table');
				// The column's foot: the last row, or the box's bottom where the
				// rows scroll inside it.
				const bottom =
					box && tableNode
						? Math.min(box.getBoundingClientRect().bottom, tableNode.getBoundingClientRect().bottom)
						: rect.bottom;
				// Marked before the copy renders, as carried rows are: the column
				// steps back while its copy is out.
				tableNode
					?.querySelectorAll<HTMLElement>(`tbody td[data-column-id="${CSS.escape(id)}"]`)
					.forEach((cell) => {
						cell.setAttribute('data-column-dragging', '');
						marked.push(cell);
					});
				flushSync(() => {
					ghost = {
						id,
						top: rect.top,
						left: rect.left,
						width: rect.width,
						height: rect.height,
						column: Math.max(rect.height, bottom - rect.top),
					};
				});
				frame = requestAnimationFrame(edgeScroll);
			}
			lastX = ev.clientX;
			place(lastX);
		};
		const detach = () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			window.removeEventListener('pointercancel', onUp);
			marked.forEach((cell) => cell.removeAttribute('data-column-dragging'));
			dragCleanup = null;
		};
		const onUp = () => {
			detach();
			drag = null;
			ghost = null;
			if (!moved) return;
			// The drag ends on the header, whose click would sort it.
			// Swallowed for this one gesture only: a drop outside the header
			// fires no click, so the guard comes off on the next tick.
			const swallow = (ev: Event) => ev.stopPropagation();
			window.addEventListener('click', swallow, { capture: true, once: true });
			setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
			if (target) {
				captureLayout();
				// The column lands from where its ghost was let go (in the table's
				// own coordinates: the table may have scrolled under the drag),
				// not from the slot it left on the far side of the table.
				const read = snapshot;
				const from = read?.lefts.get(id);
				if (read && from !== undefined)
					read.dropped = {
						id,
						left: from + lastDx + ((viewport?.scrollLeft ?? 0) - scrolledAtStart),
					};
				moveColumn(table, target.id, target.refId, target.place);
			}
		};
		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
		window.addEventListener('pointercancel', onUp);
		dragCleanup = detach;
	};

	const moveByKey = (e: KeyboardEvent & { currentTarget: HTMLElement }, id: string) => {
		if (!e.currentTarget.contains(e.target as Node)) return;
		if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
		const ids = visible.filter(canReorder).map((c) => c.id);
		const i = ids.indexOf(id);
		const refId = ids[e.key === 'ArrowLeft' ? i - 1 : i + 1];
		if (!refId) return;
		e.preventDefault();
		captureLayout();
		moveColumn(table, id, refId, e.key === 'ArrowLeft' ? 'before' : 'after');
	};

	// Columns start at their content's width. Each column is measured once
	// per page of rows at its widest on one line, header included, and
	// capped at NATURAL_CAP (a column's min width, or its header, can take
	// it past). Those widths fill the box; the column that takes the rest (a
	// `w-full` one, or the last resizable) gets what's left over. Short of
	// room, the columns that can shrink give it up together, none narrower
	// than its header, and past that the table scrolls sideways instead of
	// cutting a name in two. A column `size` always wins.
	// With resizeColumns the widths seed the sizing once and are yours from
	// there; without, they follow the box as it resizes.
	const sizing = $derived(table.getState().columnSizing);
	const seeded = $derived(Object.keys(sizing).length > 0);
	// The sizing was seeded by this component from a first load's skeleton
	// bars, so the rows that land size the columns again.
	let seededFromSkeleton = false;
	const restId = $derived(
		resizeColumns
			? flexId
			: (visible.find((c) => /(^|\s)w-full(\s|$)/.test(c.columnDef.meta?.className ?? ''))?.id ??
					[...visible].reverse().find((c) => c.accessorFn !== undefined)?.id),
	);
	let natural: { id: string; width: number; floor: number; fixed: boolean }[] | null = null;
	// Whether `natural` was read from real rows, not skeletons.
	let naturalFromRows = false;
	let fitted = $state.raw<Record<string, number> | null>(null);
	const fit = () => {
		const cols = natural;
		const viewport = wrap()?.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
		if (!cols || !viewport) return null;
		const total = cols.reduce((sum, c) => sum + c.width, 0);
		const deficit = total - viewport.clientWidth;
		const give = cols.reduce((sum, c) => sum + (c.fixed ? 0 : c.width - c.floor), 0);
		const share = deficit > 0 && give > 0 ? Math.min(1, deficit / give) : 0;
		return Object.fromEntries(
			cols.map((c) => [
				c.id,
				Math.round(c.fixed ? c.width : c.width - (c.width - c.floor) * share),
			]),
		) as Record<string, number>;
	};
	// Measured again when the rows change in number, not when they're
	// sorted, searched or edited: widths that jumped with every keystroke
	// and every sort would be worse than ones read once.
	const pageKey = $derived(`${table.options.data.length}:${table.getState().pagination.pageSize}`);
	// Rows gaining sub-rows (or losing them) widen the chevron's column: read again.
	const hasSubRows = $derived(table.getCanSomeRowsExpand());
	// The date editors' label width, read from the first row's (the one that
	// carries the sizer) and handed to the rest as --ff-date-w. Before the
	// column measuring below, so the widths it reads already hold it.
	const leadRowId = $derived(rows[0]?.id);
	const dateEditors = $derived(!!onCellEdit);
	$effect(() => {
		void [leadRowId, layoutKey, sizeClasses.variant, loading];
		const box = wrapEl;
		const editors = dateEditors;
		if (!box) return;
		const read = () => {
			let width = 0;
			box
				.querySelectorAll<HTMLElement>(
					'tbody [data-date-lead] [data-slot=date-picker-trigger] > span',
				)
				.forEach((label) => (width = Math.max(width, label.getBoundingClientRect().width)));
			if (width > 0) box.style.setProperty('--ff-date-w', `${Math.ceil(width * 100) / 100}px`);
			else box.style.removeProperty('--ff-date-w');
		};
		read();
		if (!editors) return;
		// Once more when the fonts land: the label is wider or narrower in them.
		let live = true;
		document.fonts?.ready.then(() => live && read());
		return () => {
			live = false;
		};
	});
	$effect(() => {
		void [pageKey, layoutKey, sizeClasses.variant, wrapEl, hasSubRows];
		const resize = resizeColumns;
		const isSeeded = seeded;
		const busy = loading;
		return untrack(() => {
			// Seeded widths are the reader's from then on, unless they were read
			// from a first load's skeletons: the rows that land size the columns
			// for good (a name column stayed as narrow as its skeleton bar).
			// Only widths this effect itself read off skeletons are a guess:
			// sizing the reader saved (initialState or controlled columnSizing) is
			// theirs from the first render, loading or not.
			const guessed = isSeeded && !busy && seededFromSkeleton;
			if (resize && isSeeded && !guessed) return;
			const tableNode = wrapEl?.querySelector<HTMLTableElement>('table');
			const ths = headRowRef?.querySelectorAll<HTMLElement>('th[data-column-id]');
			// Nothing measured (no visible columns yet): setting empty widths
			// would only re-render into this same effect, forever.
			if (!tableNode || !ths?.length) return;
			// The column that carries the sub-rows' chevron (see expanderId below).
			const expanderOf = table.getCanSomeRowsExpand()
				? table.getVisibleLeafColumns().find((c) => c.accessorFn !== undefined)?.id
				: undefined;
			// Loading again (a reload, a refetch): the columns keep the widths the
			// last rows gave them, so the skeletons sit where the data will land
			// and nothing moves when it does. Only a first load, with no rows read
			// yet, sizes from the headers and the skeleton bars.
			const known = natural;
			// A first load's rows have just landed in columns sized from the
			// skeletons. The headers can't have known better, so they glide to
			// the widths the rows give them (see captureLayout) instead of
			// jumping there.
			if (!busy && known && !naturalFromRows) captureLayout();
			const keep =
				busy &&
				naturalFromRows &&
				!!known &&
				known.length === ths.length &&
				Array.from(ths).every((th, i) => th.dataset.columnId === known[i].id);
			// Measured at max-content, every cell on one line, in one synchronous
			// pass that never paints.
			if (!keep) {
				naturalFromRows = !busy;
				const saved = tableNode.style.cssText;
				tableNode.style.cssText = 'table-layout:auto;width:max-content;min-width:0';
				tableNode.setAttribute('data-measuring', '');
				natural = Array.from(ths).map((th) => {
					const id = th.dataset.columnId!;
					const column = table.getColumn(id);
					const css = getComputedStyle(th);
					const pad = parseFloat(css.paddingLeft) + parseFloat(css.paddingRight);
					const head = headerWidth(th) + pad;
					let floor = Math.ceil(Math.max(head, parseFloat(css.minWidth) || 0));
					let content = th.getBoundingClientRect().width;
					// The chevron's column also fits its sub-rows' text, which a
					// collapsed row doesn't render: read from the data in the cell's own
					// font, plus the cell's padding and the chevron's 24px slot and 4px
					// gap, so opening a row never finds its children's names cut or
					// wrapped.
					if (id === expanderOf) {
						const sample = tableNode.querySelector<HTMLElement>(
							`tbody td[data-column-id="${id}"] span.min-w-0`,
						);
						const cell = sample?.closest('td');
						const cellCss = cell ? getComputedStyle(cell) : null;
						if (sample && cellCss) {
							let widest = 0;
							let widestWord = 0;
							for (const r of table.getCoreRowModel().flatRows) {
								const value = r.getValue(id);
								if (value == null || value === '') continue;
								const text = String(value);
								if (r.depth > 0) widest = Math.max(widest, textWidth(sample, text));
								for (const word of text.split(/\s+/))
									if (word) widestWord = Math.max(widestWord, textWidth(sample, word));
							}
							const chrome =
								parseFloat(cellCss.paddingLeft) + parseFloat(cellCss.paddingRight) + 24 + 4;
							if (widest > 0) content = Math.max(content, widest + chrome);
							// Short of room, a column gives up width down to its floor, and a
							// wrapping name would then break inside a word ("FieldDescripti /
							// on"). This one never goes narrower than its widest word, parents
							// and sub-rows alike, so names wrap between words only.
							if (widestWord > 0)
								floor = Math.max(floor, Math.ceil(Math.min(widestWord + chrome, NATURAL_CAP)));
						}
					}
					// A date editor's trigger can't cut its text short the way a plain
					// cell does: short of room, its column keeps the date whole instead
					// of running it into the cell's edge.
					if (tableNode.querySelector(`tbody td[data-column-id="${id}"] [data-slot=date-picker]`))
						floor = Math.max(floor, Math.ceil(Math.min(content, NATURAL_CAP)));
					const own = ownSize(table.options.columns, id);
					const isOwn = own !== undefined || !column?.getCanResize();
					return {
						id,
						width:
							own !== undefined
								? own
								: Math.ceil(isOwn ? content : Math.max(Math.min(content, NATURAL_CAP), floor)),
						floor,
						// Pinned columns keep theirs too: scrolling, not cutting, makes room.
						fixed: isOwn || !!column?.getIsPinned(),
					};
				});
				tableNode.removeAttribute('data-measuring');
				tableNode.style.cssText = saved;
			}
			if (resize) {
				const widths = fit();
				if (widths) {
					seededFromSkeleton = busy;
					table.setColumnSizing((old) => (guessed ? widths : { ...widths, ...old }));
				}
				return;
			}
			// Without resizing, the widths follow the box. The observer reports
			// the box once on observing too, before the next paint.
			const viewport = wrapEl?.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
			if (!viewport) return;
			const apply = () => {
				const widths = fit();
				if (widths && JSON.stringify(fitted) !== JSON.stringify(widths)) fitted = widths;
			};
			// Now, in this same commit: left to the observer's first report, the
			// new widths came a paint late, and rows that had just landed showed
			// for a frame in their skeletons' columns (wrapped text, three times
			// its height).
			apply();
			const observer = new ResizeObserver(apply);
			observer.observe(viewport);
			return () => observer.disconnect();
		});
	});
	const sized = $derived(resizeColumns ? seeded : fitted !== null);
	// The row-menu column hugs its button: 4px narrower in compact, where the
	// button sits flush right on the compact controls' center line.
	const trim = (id: string, w: number) =>
		id === 'actions' && sizeClasses.variant === 'compact' ? w - ACTIONS_COMPACT_TRIM : w;
	const actionsShown = $derived(
		!!table
			.getAllLeafColumns()
			.find((c) => c.id === 'actions')
			?.getIsVisible(),
	);
	const widthOf = (id: string, columnSize: number) => {
		const w = resizeColumns ? columnSize : fitted?.[id];
		return w === undefined ? undefined : trim(id, w);
	};
	// Pinned columns stick to their edge, each offset by the pinned columns
	// between it and the edge. Unsized (before the widths are measured),
	// nothing sticks.
	const pinWidth = (column: Column<TData, unknown>) =>
		trim(column.id, (resizeColumns ? column.getSize() : fitted?.[column.id]) ?? 0);
	// While a column drags wider, its edge stays in view: past the box's
	// right edge (or under the frozen columns there), the table scrolls with
	// it. Without this the last column grew out of sight and a drag to the
	// right looked like it did nothing.
	const resizingId = $derived(table.getState().columnSizingInfo.isResizingColumn || null);
	const resizingWidth = $derived(resizingId ? sizing[resizingId] : undefined);
	$effect(() => {
		void resizingWidth;
		const id = resizingId;
		untrack(() => {
			const headRow = headRowRef;
			const viewport = wrapEl?.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
			if (!id || !headRow || !viewport) return;
			const th = headRow.querySelector<HTMLElement>(`th[data-column-id="${CSS.escape(id)}"]`);
			const rightIds = table.getRightVisibleLeafColumns().map((c) => c.id);
			if (!th || rightIds.includes(id)) return;
			let edge = viewport.getBoundingClientRect().right;
			for (const rightId of rightIds) {
				const pinned = headRow.querySelector<HTMLElement>(
					`th[data-column-id="${CSS.escape(rightId)}"]`,
				);
				if (pinned) edge = Math.min(edge, pinned.getBoundingClientRect().left);
			}
			const over = th.getBoundingClientRect().right - edge;
			if (over > 0) viewport.scrollLeft += over;
		});
	});
	const pinsKey = $derived(
		sized
			? [
					...table.getLeftVisibleLeafColumns().map((c) => `l:${c.id}:${pinWidth(c)}`),
					...table.getRightVisibleLeafColumns().map((c) => `r:${c.id}:${pinWidth(c)}`),
				].join('|')
			: '',
	);
	const pins = $derived.by(() => {
		const map: Record<string, PinInfo> = {};
		if (!pinsKey) return map;
		// visible is read for the outer column only, which pinsKey's order settles.
		const shown = untrack(() => visible);
		const lefts = pinsKey
			.split('|')
			.filter((p) => p.startsWith('l:'))
			.map((p) => p.split(':'));
		const rights = pinsKey
			.split('|')
			.filter((p) => p.startsWith('r:'))
			.map((p) => p.split(':'));
		let at = 0;
		lefts.forEach(([, id, w], i) => {
			map[id] = {
				side: 'left',
				offset: at,
				edge: i === lefts.length - 1,
				outer: i === 0 && shown[0]?.id === id,
			};
			at += Number(w);
		});
		at = 0;
		[...rights].reverse().forEach(([, id, w], i) => {
			map[id] = {
				side: 'right',
				offset: at,
				edge: i === rights.length - 1,
				outer: i === 0 && shown[shown.length - 1]?.id === id,
			};
			at += Number(w);
		});
		return map;
	});
	const pinnedLeft = $derived(pinsKey.includes('l:'));
	const pinnedRight = $derived(pinsKey.includes('r:'));
	// How far the pinned columns reach in from each side: the scroll fade
	// sits there, at the divider, rather than on the box's outer edges.
	const pinWidths = $derived(
		pinsKey
			.split('|')
			.filter(Boolean)
			.reduce(
				(sum, p) => {
					const [side, , w] = p.split(':');
					return side === 'l' ? { ...sum, l: sum.l + Number(w) } : { ...sum, r: sum.r + Number(w) };
				},
				{ l: 0, r: 0 },
			),
	);
	// Where the table sits in its sideways scroll, on the root, for the
	// pinned cells: edged with a hairline only while content passes under
	// them (where scroll-driven animations are missing).
	$effect(() => {
		void sized;
		const root = wrapEl;
		const viewport = root?.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
		if (!root || !viewport) return;
		const mark = () => {
			const max = viewport.scrollWidth - viewport.clientWidth;
			root.toggleAttribute('data-x-start', viewport.scrollLeft > 0.5);
			root.toggleAttribute('data-x-end', max - viewport.scrollLeft > 0.5);
			// The visible width, for what stays put while the table scrolls (the
			// empty state's message).
			root.style.setProperty('--table-view-w', `${viewport.clientWidth}px`);
		};
		mark();
		viewport.addEventListener('scroll', mark, { passive: true });
		const observer = new ResizeObserver(mark);
		observer.observe(viewport);
		const content = viewport.firstElementChild;
		if (content) observer.observe(content);
		return () => {
			viewport.removeEventListener('scroll', mark);
			observer.disconnect();
		};
	});
	// The scroll fade dissolves the rows toward the frozen columns with a
	// mask, and a mask takes the selection's fill with the text: a selected
	// row faded to the page color there. Behind the rows (outside the mask),
	// each selected row gets a band over the fade's width that is the
	// selection color where the mask has taken it and nothing where it
	// hasn't: band and masked fill add up to the fill, so a selected row
	// keeps its color to the frozen edge and only its content fades. The
	// bands follow the same scroll timeline as the mask (PIN_CSS), so they
	// come in as it does; without scroll timelines there is no fade and no
	// band. Placed straight on the DOM: nothing renders for it.
	let fadeHostRef = $state<HTMLDivElement | null>(null);
	// The hovered row gets the same from one band that rides the highlight:
	// Table reports the fill's box every frame it moves, and the band takes
	// its place, height and opacity (in the hover color; over a selected
	// row the two bands add up, as the two fills do).
	let hoverFadeRef = $state<HTMLDivElement | null>(null);
	// And the highlight's own copy over the frozen columns (see its portal).
	let pinHoverRef = $state<HTMLDivElement | null>(null);
	// The fills again over the bottom scroll fade, between the frozen
	// columns: the fade thins the rows' text into the page, and a selected
	// or hovered row's fill under it went dark with it, while the frozen
	// columns' own copies (drawn above the fade) kept theirs.
	let bottomFillHostRef = $state<HTMLDivElement | null>(null);
	let bottomHoverRef = $state<HTMLDivElement | null>(null);
	// The box and grip the highlight carries, over frozen leading columns
	// (whose opaque cells hide the highlight's own): this band follows the
	// highlight as the frozen columns' fill does, and the markers render
	// into its host.
	let pinMarkerRef = $state<HTMLDivElement | null>(null);
	let pinMarkerHost = $state<HTMLDivElement | null>(null);
	// The selection over the frozen columns: Table draws a live copy of its
	// fills into each of these, one per frozen side (see the overlay below).
	let mirrorLeft = $state<HTMLDivElement | null>(null);
	let mirrorRight = $state<HTMLDivElement | null>(null);
	const selectionMirrors = $derived([mirrorLeft, mirrorRight]);
	let fadeBase = 0;
	// The runs the bands were last built for: a render that leaves them
	// where they were (a drag step elsewhere, a hover) rebuilds nothing.
	let bandsKey = '';
	// The highlight's last frame, to place the bands again when the table
	// moves under them without the highlight moving in it (a scroll).
	let lastHoverBox: { y: number; height: number; opacity: number } | null = null;
	const bands = () => untrack(() => [hoverFadeRef, pinHoverRef, bottomHoverRef, pinMarkerRef]);
	const placeHoverFade = (box: { y: number; height: number; opacity: number }) => {
		lastHoverBox = box;
		for (const band of bands()) {
			if (!band) continue;
			band.style.transform = `translateY(${fadeBase + box.y}px)`;
			band.style.height = `${box.height}px`;
			band.style.opacity = String(box.opacity);
		}
	};
	const placeFadeBands = () => {
		const host = untrack(() => fadeHostRef);
		const box = wrap();
		if (!host || !box) return;
		{
			// Where the table's own box starts inside the scroll box, for both
			// kinds of band (it moves when the table scrolls up and down).
			const container = box.querySelector('table')?.parentElement;
			const viewport = box.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
			// What draws over or behind the rows from outside the scroll box (the
			// fade bands, the frozen columns' fills) is placed in the table's own
			// coordinates and rides its scroll up and down (`ff-ride`): a
			// scroll-driven transform, which moves in the scroll's own frame.
			// Placed from scroll events instead, it trailed a fast scroll by a
			// frame, and the frozen columns' fills lagged behind their rows.
			const scrollTop = viewport?.scrollTop ?? 0;
			if (container) {
				const base =
					container.getBoundingClientRect().top - box.getBoundingClientRect().top + scrollTop;
				if (base !== fadeBase) {
					fadeBase = base;
					const last = lastHoverBox;
					if (last)
						for (const band of bands())
							if (band) band.style.transform = `translateY(${base + last.y}px)`;
				}
			}
			if (viewport)
				box.style.setProperty(
					'--ff-scroll-y',
					`${Math.max(0, viewport.scrollHeight - viewport.clientHeight)}px`,
				);
			// Where there are no scroll timelines the riders follow the scroll
			// event (an animation, where there is one, takes over this style).
			box.querySelectorAll<HTMLElement>('.ff-ride').forEach((rider) => {
				rider.style.transform = `translateY(${-scrollTop}px)`;
			});
			const frame = host.parentElement;
			if (frame && viewport)
				frame.style.setProperty(
					'--ff-fade',
					getComputedStyle(viewport).getPropertyValue('--scroll-fade-size').trim() || '48px',
				);
			// How far in from the box's edges the frozen cells start (the row
			// fill overhangs the table by that much on each side).
			const rect = box.getBoundingClientRect();
			const lefts = box.querySelector<HTMLElement>('thead th.ff-pin-l')?.getBoundingClientRect();
			const rights = Array.from(box.querySelectorAll<HTMLElement>('thead th.ff-pin-r'))
				.pop()
				?.getBoundingClientRect();
			box.style.setProperty('--ff-inset-l', `${lefts ? Math.max(0, lefts.left - rect.left) : 0}px`);
			box.style.setProperty(
				'--ff-inset-r',
				`${rights ? Math.max(0, rect.right - rights.right) : 0}px`,
			);
			// How far the frozen columns reach in, as they are drawn. The widths
			// the columns were fitted to (the root's own --pin-l / --pin-r) fall
			// short for a frozen column that takes the room left over (`w-full`):
			// it is wider than its fitted width, and the fills over the frozen
			// columns stopped partway across it, leaving a blank stretch in a
			// selected or hovered row.
			const lastLeft = Array.from(box.querySelectorAll<HTMLElement>('thead th.ff-pin-l'))
				.pop()
				?.getBoundingClientRect();
			const firstRight = box
				.querySelector<HTMLElement>('thead th.ff-pin-r')
				?.getBoundingClientRect();
			if (lastLeft)
				box.style.setProperty('--pin-l', `${Math.max(0, lastLeft.right - rect.left)}px`);
			if (firstRight)
				box.style.setProperty('--pin-r', `${Math.max(0, rect.right - firstRight.left)}px`);
			// The selection's copies over the frozen columns. Each sits where
			// the table's own box does when its side is at rest: the left one as
			// if the table weren't scrolled, the right one as if it were scrolled
			// to its end, so a fill's rounded end stays at the box's edge. Cut
			// off at the header's bottom, which the rows scroll under.
			// A header cell, not the thead: filled, the cells stick while the
			// thead scrolls away with the rows, and read from it the cut-off
			// rose with the scroll until the frozen columns' fills drew over the
			// header.
			const head = box.querySelector('thead th')?.getBoundingClientRect();
			box.style.setProperty('--ff-head', `${head ? Math.max(0, head.bottom - rect.top) : 0}px`);
			if (container && viewport) {
				const at = container.getBoundingClientRect();
				const rest = at.left + viewport.scrollLeft;
				const end = rest - Math.max(0, viewport.scrollWidth - viewport.clientWidth);
				box.querySelectorAll<HTMLElement>('[data-pin-mirror]').forEach((mirror) => {
					// The clipping box, not the rider between it and the mirror
					// (which is wherever the scroll has taken it).
					const clip = (
						mirror.closest('.ff-ride')?.parentElement ?? mirror.parentElement!
					).getBoundingClientRect();
					const x = (mirror.dataset.pinMirror === 'left' ? rest : end) - clip.left;
					// In the table's coordinates: its rider carries the scroll.
					mirror.style.transform = `translate(${x}px, ${at.top + scrollTop - clip.top}px)`;
					mirror.style.width = `${(container as HTMLElement).offsetWidth}px`;
				});
			}
		}
		const picked = Array.from(
			box.querySelectorAll<HTMLElement>('tbody tr[data-state=selected]:not([data-row-dragging])'),
		);
		const viewport = box.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
		const container = box.querySelector('table')?.parentElement;
		const bottomHost = untrack(() => bottomFillHostRef);
		if (!picked.length || !viewport || !container) {
			bandsKey = '';
			if (host.childElementCount) host.replaceChildren();
			if (bottomHost?.childElementCount) bottomHost.replaceChildren();
			return;
		}
		const base = fadeBase;
		// One band per run of selected rows (layout offsets: a row mid-slide
		// reads where it lands).
		const runs: { top: number; bottom: number }[] = [];
		for (const tr of picked) {
			const top = base + tr.offsetTop;
			const bottom = top + tr.offsetHeight;
			const last = runs[runs.length - 1];
			if (last && Math.abs(last.bottom - top) < 1) last.bottom = bottom;
			else runs.push({ top, bottom });
		}
		const key = runs.map((r) => `${r.top}:${r.bottom}`).join(',');
		if (key === bandsKey && host.childElementCount && (!bottomHost || bottomHost.childElementCount))
			return;
		bandsKey = key;
		const made = runs.flatMap(({ top, bottom }) =>
			(['l', 'r'] as const).map((side) => {
				const band = document.createElement('div');
				band.className = side === 'l' ? 'ff-fade-l' : 'ff-fade-r';
				band.style.cssText =
					`position:absolute;top:${top}px;height:${bottom - top}px;width:var(--ff-fade,48px);` +
					(side === 'l'
						? 'left:var(--pin-l,0px);background:linear-gradient(to right,var(--active),transparent)'
						: 'right:var(--pin-r,0px);background:linear-gradient(to left,var(--active),transparent)');
				return band;
			}),
		);
		host.replaceChildren(...made);
		bottomHost?.replaceChildren(
			...runs.map(({ top, bottom }) => {
				const band = document.createElement('div');
				band.style.cssText = `position:absolute;left:0;right:0;top:${top}px;height:${bottom - top}px;background:var(--active)`;
				return band;
			}),
		);
	};
	// After every render (a selection, a sort, a page turn), and when the
	// rows change size or the table scrolls up and down inside its box.
	$effect(() => {
		void commitKey;
		void [fadeHostRef, bottomFillHostRef, mirrorLeft, mirrorRight];
		untrack(placeFadeBands);
	});
	$effect(() => {
		const box = wrapEl;
		const viewport = box?.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
		const tableNode = box?.querySelector('table');
		if (!box || !viewport || !tableNode) return;
		const observer = new ResizeObserver(placeFadeBands);
		observer.observe(tableNode);
		observer.observe(box);
		viewport.addEventListener('scroll', placeFadeBands, { passive: true });
		return () => {
			observer.disconnect();
			viewport.removeEventListener('scroll', placeFadeBands);
		};
	});

	// Keys, like a spreadsheet's rows (Google Sheets, Gmail):
	//   ↓ on a header  the first row
	//   ↑ / ↓          the row above / below; Home / End the first / last.
	//                  From a control (checkbox, link, row menu) it's the same
	//                  column's control in that row
	//   Shift + ↑ ↓    grows or shrinks the selection from where it started
	//   X / Enter      selects or clears the focused row (from the row or
	//                  its checkbox). Without a selection column, Enter
	//                  opens the row (onRowClick)
	//   Space          opens the row (onRowClick), else selects it
	//   Enter / Space  on a row that can't be opened or selected, opens or
	//                  closes its sub-rows
	//   ⌘A / Ctrl+A    selects every row, on every page
	//   Esc            clears the selection
	// Rows are focusable whenever they can be selected, opened or expanded,
	// so navigation never depends on a selection column: one tab stop for
	// the body (the row last focused, else the first). A hovered
	// row counts as focused while nothing else is (see below).
	const hasSelection = $derived(table.getAllLeafColumns().some((c) => c.id === 'select'));
	// A drag down the boxes is under way (see startDragSelect).
	let dragSelecting = $state(false);
	$effect(() => {
		const key = table.getState;
		dragSelectListeners.set(key, (on: boolean) => (dragSelecting = on));
		return () => {
			dragSelectListeners.delete(key);
		};
	});
	const rowsFocusable = $derived(
		hasSelection || !!onRowClick || !!onRowReorder || table.getCanSomeRowsExpand(),
	);
	// The hover fill says "this row does something". Where nothing does (no
	// click, no box, no menu, no handle, no sub-rows, no editors), there is
	// none. Only the fill goes: what rides the highlight (the box, the
	// handle) and the keyboard's place still follow it.
	const rowHoverOn = $derived(rowHover ?? (rowsFocusable || !!onCellEdit || actionsShown));
	// The far end of a Shift + arrow range, so the next step can shrink it.
	let rangeHead: string | null = null;
	const extendTo = (fromId: string, toId: string) => {
		const ids = rows.map((r) => r.id);
		// A range needs its anchor among these rows (as a shift-click does):
		// one left on another page starts over from the focused row.
		const stored = selectionAnchors.get(table.getState);
		const onPage = stored !== undefined && ids.includes(stored);
		if (!onPage) rangeHead = null;
		const anchor = onPage ? stored : fromId;
		const span = (a: string, b: string) => {
			const i = ids.indexOf(a);
			const j = ids.indexOf(b);
			return i === -1 || j === -1 ? [] : ids.slice(Math.min(i, j), Math.max(i, j) + 1);
		};
		const before = new Set(span(anchor, rangeHead ?? fromId));
		const after = new Set(span(anchor, toId));
		table.setRowSelection((old) => {
			const next = { ...old };
			for (const id of before) if (!after.has(id)) delete next[id];
			for (const id of after) next[id] = true;
			return next;
		});
		selectionAnchors.set(table.getState, anchor);
		rangeHead = toId;
	};
	const toggleRow = (id: string) => {
		const row = rows.find((r) => r.id === id);
		if (!row?.getCanSelect()) return;
		row.toggleSelected();
		selectionAnchors.set(table.getState, id);
		rangeHead = null;
	};
	const focusFirstRow = () => {
		const tr = wrap()?.querySelector<HTMLElement>('tbody tr[data-row-id]');
		if (!tr) return false;
		const target = rowsFocusable
			? tr
			: tr.querySelector<HTMLElement>(
					'button, a[href], input, [role=checkbox], [tabindex]:not([tabindex="-1"])',
				);
		if (!target) return false;
		target.focus();
		return true;
	};
	// A held key repeats faster than a frame (30 a second and up), and each
	// step that changes the rows is a full commit: undo, redo, a row move.
	// Those take one step per frame; repeats that land before the last step
	// has painted are dropped, so the table keeps pace with the key instead
	// of queueing work it shows late.
	let stepBusy = false;
	const heldStep = (e: KeyboardEvent) => {
		if (e.repeat && stepBusy) return false;
		stepBusy = true;
		requestAnimationFrame(() => {
			stepBusy = false;
		});
		return true;
	};
	// Whether a key other than Escape was pressed since the last press of
	// the pointer in the table: Escape after a click (on Select all, say)
	// clears the selection without leaving a focus ring behind. Any key
	// makes the browser show the ring on what has focus, Escape included.
	let keyedSincePointer = true;
	const onBodyKeyDown = (e: KeyboardEvent & { currentTarget: EventTarget & HTMLTableElement }) => {
		const target = e.target as HTMLElement;
		// Typing in a field (a search, an editable cell) keeps its keys.
		if (target.closest('input, textarea, select, [contenteditable=true]')) return;
		const mod = e.metaKey || e.ctrlKey;
		const letter = e.key.toLowerCase();
		if (
			mod &&
			!e.altKey &&
			((letter === 'z' && e.shiftKey) || (letter === 'y' && e.ctrlKey && !e.metaKey)) &&
			onRedo
		) {
			e.preventDefault();
			if (heldStep(e)) onRedo();
			return;
		}
		if (mod && !e.altKey && !e.shiftKey && letter === 'z' && onUndo) {
			e.preventDefault();
			if (heldStep(e)) onUndo();
			return;
		}
		// Keys from a menu or a calendar opened in the table (portalled, but
		// bubbling here through React) are the popup's: its Escape closes it
		// and leaves the selection alone.
		if (!e.currentTarget.contains(target)) return;
		if (hasSelection && mod && !e.altKey && e.key.toLowerCase() === 'a') {
			e.preventDefault();
			selectAllRows(table, true);
			return;
		}
		if (hasSelection && e.key === 'Escape' && Object.keys(table.getState().rowSelection).length) {
			e.preventDefault();
			table.resetRowSelection();
			selectionAnchors.delete(table.getState);
			rangeHead = null;
			if (!keyedSincePointer) {
				// Focused again, as it was by the click: no ring.
				target.blur();
				target.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
			}
			return;
		}
		// Alt + ↑ / ↓ moves rows a place, as Alt + ← / → moves a column from
		// its header: the selected rows when there are any, whichever row the
		// keys come from (the selection is what's being worked on, so pointing
		// elsewhere doesn't change what moves); else the row itself.
		if (
			reorderShown &&
			onRowReorder &&
			e.altKey &&
			!mod &&
			!e.shiftKey &&
			(e.key === 'ArrowUp' || e.key === 'ArrowDown')
		) {
			if (sorted) {
				e.preventDefault();
				if (!e.repeat) sortAsk = true;
				return;
			}
			const tr = target.closest<HTMLElement>('tbody tr[data-row-id]');
			const row = tr === target ? rows.find((r) => r.id === tr.dataset.rowId) : undefined;
			const tops = rows.filter((r) => r.depth === 0);
			const picked = tops.filter((r) => r.getIsSelected());
			if (row && (picked.length > 0 || row.depth === 0)) {
				e.preventDefault();
				const up = e.key === 'ArrowUp';
				// Selected rows step together past the row before the first of
				// them (or after the last), closing any gaps between them.
				const moving = picked.length > 0 ? picked : [row];
				const ref = up
					? tops[tops.indexOf(moving[0]) - 1]
					: tops[tops.indexOf(moving[moving.length - 1]) + 1];
				if (ref && heldStep(e)) {
					// A held key steps without the slide: a move every frame leaves
					// no time for one, and reading every row's place to start it
					// was most of what each step cost.
					if (!e.repeat) captureLayout();
					// The row the keys came from keeps focus and the highlight when
					// it is one of those moving; a row only pointed at stays as it is.
					if (moving.includes(row)) refocusRow = row.id;
					onRowReorder({ rows: moving, target: ref, place: up ? 'before' : 'after' });
				}
				return;
			}
		}
		if (mod || e.altKey) return;
		if (target.closest('thead')) {
			// A header steps down into the rows.
			if (e.key === 'ArrowDown' && focusFirstRow()) e.preventDefault();
			return;
		}
		const tr = target.closest<HTMLTableRowElement>('tbody tr[data-row-id]');
		if (!tr) return;
		const id = tr.dataset.rowId!;
		const onRow = target === tr;
		// The row's checkbox (or its cell) toggles like the row itself; Enter
		// on a link or the row menu keeps its own meaning.
		const onBox = !!target.closest('[role=checkbox], [data-select-hit]');
		const key = e.key.toLowerCase();
		if (hasSelection && !e.repeat && (key === 'x' || (key === 'enter' && (onRow || onBox)))) {
			e.preventDefault();
			toggleRow(id);
			return;
		}
		if (onRow && (e.key === 'Enter' || e.key === ' ') && !e.repeat) {
			const row = rows.find((r) => r.id === id);
			if (!row) return;
			if (onRowClick) {
				e.preventDefault();
				onRowClick(row);
			} else if (e.key === ' ' && hasSelection) {
				e.preventDefault();
				toggleRow(id);
			} else if (row.getCanExpand()) {
				// Nothing else to do with the row: the key opens or closes it.
				e.preventDefault();
				toggleExpanded(row as Row<unknown>, !row.getIsExpanded());
			}
			return;
		}
		// Sub-rows, as in a tree: → opens a row, or steps into its first child
		// once open; ← closes it, or steps up to its parent.
		if (onRow && !e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
			const row = rows.find((r) => r.id === id);
			if (!row) return;
			const step = (to: Element | null | undefined) => {
				if (!(to instanceof HTMLElement)) return;
				e.preventDefault();
				to.focus({ preventScroll: true });
				revealRow(to, fill ? (wrap()?.querySelector('thead')?.offsetHeight ?? 0) : 0);
			};
			if (e.key === 'ArrowRight') {
				if (row.getCanExpand() && !row.getIsExpanded()) {
					e.preventDefault();
					toggleExpanded(row as Row<unknown>, true);
				} else if (row.getIsExpanded()) step(tr.nextElementSibling);
			} else if (row.getIsExpanded()) {
				e.preventDefault();
				toggleExpanded(row as Row<unknown>, false);
			} else if (row.parentId) {
				step(tr.parentElement?.querySelector(`tr[data-row-id="${CSS.escape(row.parentId)}"]`));
			}
			return;
		}
		if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
		const bodyRows = Array.from((tr.parentElement as HTMLTableSectionElement).rows).filter(
			(r) => r.dataset.rowId,
		);
		const from = bodyRows.indexOf(tr);
		const order =
			e.key === 'ArrowUp'
				? bodyRows.slice(0, from).reverse()
				: e.key === 'ArrowDown'
					? bodyRows.slice(from + 1)
					: e.key === 'Home'
						? bodyRows.slice(0, from)
						: bodyRows.slice(from + 1).reverse();
		// From the row itself, the next row; from a control, the same column's
		// control in the next row that has one.
		const col = target.closest('td')?.cellIndex ?? -1;
		const control = (r: HTMLTableRowElement): HTMLElement | null =>
			onRow
				? r
				: (r.cells[col]?.querySelector<HTMLElement>(
						'button, a[href], input, [role=checkbox], [tabindex]:not([tabindex="-1"])',
					) ?? null);
		const next = order.find((r) => control(r));
		if (!next) return;
		e.preventDefault();
		control(next)!.focus({ preventScroll: true });
		// Arrows keep one row ahead in view, so you see what's next before you
		// reach it; Home / End just bring their row in.
		const ahead =
			e.key === 'ArrowUp' || e.key === 'ArrowDown'
				? (order[order.indexOf(next) + 1] ?? next)
				: next;
		revealRow(ahead, fill ? (wrap()?.querySelector('thead')?.offsetHeight ?? 0) : 0);
		if (hasSelection && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
			extendTo(id, next.dataset.rowId!);
		} else if (!e.shiftKey) {
			rangeHead = null;
		}
	};
	// A hovered row counts as focused: a row key moves focus to the row under
	// the pointer and runs there, so you can point at a row and carry on from
	// the keyboard. It applies while focus rests on the page (or a preview
	// frame around the table), or on a row or its controls when the pointer
	// has moved since the last key (a resting pointer doesn't pull focus back
	// while the keys walk away from it). Window capture, so the table answers
	// before page shortcuts; the original key stops and its replay starts
	// from the row.
	$effect(() => {
		if (!rowsFocusable) return;
		const selectable = hasSelection;
		// Read live, never captured: the ScrollArea root can remount (filling
		// switches its orientation), and a listener on the old one hears
		// nothing, which left hover pickup working only the first time.
		let pointerFresh = false;
		let last: { x: number; y: number } | null = null;
		// Only a real move counts: a scroll under a still pointer fires moves at
		// the same spot, and those mustn't hand the keys back to the hover.
		const onPointerMove = (e: PointerEvent) => {
			if (last && last.x === e.clientX && last.y === e.clientY) return;
			last = { x: e.clientX, y: e.clientY };
			if (wrap()?.contains(e.target as Node)) pointerFresh = true;
		};
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		const ROW_KEYS = new Set([
			'ArrowUp',
			'ArrowDown',
			'ArrowLeft',
			'ArrowRight',
			'Home',
			'End',
			'Enter',
			' ',
			'x',
			'X',
			'Escape',
			'a',
			'A',
		]);
		const onKey = (e: KeyboardEvent) => {
			if (e.defaultPrevented || e.isComposing || !ROW_KEYS.has(e.key)) return;
			const mod = e.metaKey || e.ctrlKey;
			// Alt + ↑ / ↓ moves the row under the pointer, where rows reorder.
			const move =
				e.altKey &&
				!mod &&
				!e.shiftKey &&
				(e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
				untrack(() => reorderShown);
			// ⌘A / Ctrl+A is the only other modified key; a bare A is the page's.
			if ((e.key === 'a' || e.key === 'A') !== mod || (e.altKey && !move)) return;
			// Select-all and clear only when they'd do something, so Escape still
			// closes what the page has open.
			if (mod && !selectable) return;
			// X selects; without a selection column it's the page's.
			if ((e.key === 'x' || e.key === 'X') && !selectable) return;
			if (e.key === 'Escape' && !(selectable && Object.keys(table.getState().rowSelection).length))
				return;
			const box = wrap();
			if (!box) return;
			const active = document.activeElement as HTMLElement | null;
			const resting = !active || active === document.body || active.contains(box);
			// Focus on a row or a control in one (not a field being typed in).
			const inRows =
				!!active?.closest('tbody tr[data-row-id]') &&
				box.contains(active) &&
				!active.closest('input, textarea, select, [contenteditable=true]');
			const fresh = pointerFresh;
			pointerFresh = false;
			// ⌘A over the table is the table's wherever focus was left, short of
			// a field being typed in or an open popup: a button pressed last
			// (Rows per page, a toolbar tool) keeps focus, and the key then
			// selected every word on the page instead of the rows. Over the
			// header too, where it goes through the row holding the tab stop.
			const selectAll =
				mod &&
				box.matches(':hover') &&
				// Not the replay below, which starts from a row.
				!active?.closest('tbody tr[data-row-id]') &&
				!active?.closest(
					'input, textarea, select, [contenteditable=true], [role=dialog], [role=menu], [role=listbox]',
				);
			const tr =
				box.querySelector<HTMLElement>('tbody tr[data-row-id]:hover') ??
				(selectAll ? box.querySelector<HTMLElement>("tbody tr[data-row-id][tabindex='0']") : null);
			if (!tr || !(resting || selectAll || (inRows && fresh && !tr.contains(active)))) return;
			e.preventDefault();
			e.stopPropagation();
			tr.focus({ preventScroll: true });
			tr.dispatchEvent(
				new KeyboardEvent('keydown', {
					key: e.key,
					code: e.code,
					shiftKey: e.shiftKey,
					altKey: e.altKey,
					metaKey: e.metaKey,
					ctrlKey: e.ctrlKey,
					bubbles: true,
					cancelable: true,
				}),
			);
		};
		window.addEventListener('keydown', onKey, true);
		return () => {
			window.removeEventListener('keydown', onKey, true);
			window.removeEventListener('pointermove', onPointerMove);
		};
	});
	// The body keeps exactly one tab stop. The stop roves in the DOM (see the
	// rows' onFocus) while each row still renders its own, so a sort could
	// leave two rows with one, and a filter none.
	$effect(() => {
		void commitKey;
		if (!rowsFocusable) return;
		const body = wrap()?.querySelector('tbody');
		if (!body) return;
		const stops = Array.from(body.querySelectorAll<HTMLElement>("tr[data-row-id][tabindex='0']"));
		if (stops.length === 0) {
			const first = body.querySelector<HTMLElement>('tr[data-row-id]');
			if (first) first.tabIndex = 0;
			return;
		}
		if (stops.length === 1) return;
		const keep = stops.find((tr) => tr.contains(document.activeElement)) ?? stops[0];
		for (const tr of stops) if (tr !== keep) tr.tabIndex = -1;
	});
	// The table scrolling sideways while an editor's popup is open (a menu,
	// a list, a calendar) closes the popup, as Esc would, rather than let it
	// ride its trigger out of the table's box. The reveal's own scroll (an
	// editor bringing its cell into view) doesn't count.
	$effect(() => {
		const box = wrapEl;
		const viewport = box?.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]');
		if (!box || !viewport) return;
		let x = viewport.scrollLeft;
		const onScroll = () => {
			if (viewport.scrollLeft === x) return;
			x = viewport.scrollLeft;
			if (holds === 0) return;
			if (performance.now() - Number(viewport.dataset.revealedAt ?? 0) < 400) return;
			const active = document.activeElement;
			if (!active || box.contains(active)) {
				// Focus on the trigger (a menu that keeps focus there) or nowhere.
				const open = box.querySelector<HTMLElement>('tbody [aria-expanded=true]');
				open?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
				return;
			}
			active.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		};
		viewport.addEventListener('scroll', onScroll, { passive: true });
		return () => viewport.removeEventListener('scroll', onScroll);
	});

	$effect(() => {
		extras._registerFocus?.(focusFirstRow);
		extras._registerRoot?.(() => wrap());
	});

	// With sub-rows, the first data column carries the chevron and the
	// indent.
	const expanderId = $derived(
		table.getCanSomeRowsExpand() ? visible.find((c) => c.accessorFn !== undefined)?.id : undefined,
	);

	// Rows move by their handle (rowHandleColumn) while nothing sorts them.
	// A sort decides the order, so a move can't hold under one: the handles
	// stay, and a move (a row dropped, Alt + ↑ / ↓ pressed) asks whether to
	// remove the sort first rather than doing nothing or dropping it unasked.
	const reorderShown = $derived(!!onRowReorder && !loading && visible[0]?.id === 'drag');
	const sorted = $derived(table.getState().sorting.length > 0);
	let sortAsk = $state(false);
	// The drop that raised the question, made once the sort is removed.
	let pendingMove: DataTableRowMove<TData> | null = null;
	// A copy of the dragged row follows the pointer and a line marks where
	// it would land; both are placed straight on their elements, so a drag
	// re-renders nothing until it ends.
	let rowGhost = $state.raw<{
		top: number;
		left: number;
		width: number;
		height: number;
		count: number;
		/** More rows are carried than the copy has room to show. */
		cut: boolean;
		/** The carried rows: while they ride in the copy, the ones left in
		 *  place drop their selection fill (the copy keeps it, checks and all). */
		ids: readonly string[];
	} | null>(null);
	let rowGhostRef = $state<HTMLDivElement | null>(null);
	let dropLineRef = $state<HTMLDivElement | null>(null);
	let draggedRow: HTMLTableRowElement | null = null;
	// Every row the drag carries and where it sits in the copy, from the
	// copy's top.
	let draggedRows: { el: HTMLElement; top: number; height: number }[] = [];
	const ghostUp = $derived(rowGhost !== null);
	$effect(() => {
		if (!ghostUp) return;
		// The shape is read when the drag starts; it can't change during one.
		const ghostShape = untrack(() => shape.bg);
		const host = untrack(() => rowGhostRef);
		const tr = draggedRow;
		const source = tr?.closest('table');
		if (!host || !tr || !source) return;
		const slot = host.querySelector<HTMLElement>('[data-row-ghost-row]');
		if (!slot) return;
		// The row itself, copied as it looks right now: a one-row table with
		// the real one's classes (its type), each cell at the width it has,
		// and what the row took from the table around it written onto the copy
		// (the cell padding, the chevron's inset, how opaque a frozen cell is),
		// since the copy lives outside it.
		const rowCss = getComputedStyle(tr);
		const scrollLeft = wrap()?.querySelector('[data-slot=scroll-area-viewport]')?.scrollLeft ?? 0;
		const carried = draggedRows.length
			? draggedRows
			: [{ el: tr as HTMLElement, top: 0, height: tr.offsetHeight }];
		// Rows that touch share a block; rows apart keep the gap between them,
		// so the copy reads as the selection it is, where it is.
		const runs: (typeof carried)[] = [];
		for (const item of carried) {
			const run = runs[runs.length - 1];
			const last = run?.[run.length - 1];
			if (last && Math.abs(last.top + last.height - item.top) < 1) run.push(item);
			else runs.push([item]);
		}
		const blocks = runs.map((run) => {
			const block = document.createElement('div');
			// Each block is lifted like a dragged header: the --active fill over
			// the page background. The fill lies over the copy, so frozen cells
			// (opaque) take it with the rest.
			block.className = cn(GHOST_BLOCK, ghostShape);
			block.style.top = `${run[0].top}px`;
			block.style.height = `${run.reduce((sum, item) => sum + item.height, 0)}px`;
			const copy = document.createElement('table');
			copy.className = source.className;
			copy.style.cssText = `table-layout:fixed;min-width:0;width:${tr.offsetWidth}px;--table-cell-py:${rowCss.getPropertyValue('--table-cell-py')}`;
			const body = document.createElement('tbody');
			for (const { el: from } of run) {
				const row = from.cloneNode(true) as HTMLElement;
				row.removeAttribute('data-row-id');
				row.removeAttribute('data-row-dragging');
				row.classList.remove('is-active');
				Array.from(row.children).forEach((cell, i) => {
					const origin = from.children[i] as HTMLElement;
					const css = getComputedStyle(origin);
					// Held to its width from both sides: a column's own min or max
					// width would otherwise size the copy's cell differently.
					const w = origin.getBoundingClientRect().width;
					// Frozen cells stay sticky: the copy scrolls sideways as far as
					// the table has, so they sit where the row's do, over what
					// passed under.
					(cell as HTMLElement).style.cssText +=
						`;box-sizing:border-box;width:${w}px;min-width:${w}px;max-width:${w}px;--ff-pin:${css.getPropertyValue('--ff-pin') || 0};--expander-pl:${css.getPropertyValue('--expander-pl')}`;
				});
				// The handle shows on the row that was grabbed, and each row's
				// box, as they do on the row under the pointer (there, the
				// highlight carries them).
				row.querySelectorAll<HTMLElement>('[data-row-handle], [data-select-hit]').forEach((el) => {
					if (el.matches('[data-row-handle]')) {
						if (from !== tr) return;
						el.style.display = 'flex';
					}
					el.style.setProperty('opacity', '1', 'important');
				});
				body.append(row);
			}
			copy.append(body);
			block.append(copy);
			return block;
		});
		slot.replaceChildren(...blocks);
		for (const block of blocks) block.scrollLeft = scrollLeft;
	});

	/** Where a set of top-level rows would land for a pointer at `y`: the
	 *  row to put them next to and the line to draw, or null where the drop
	 *  would change nothing. Sub-rows travel with their parent, so the gaps
	 *  are the ones between top-level rows. */
	const rowDropTarget = (body: HTMLElement, y: number, moving: Set<string>) => {
		const byId = new Map(rows.map((r) => [r.id, r]));
		const groups: { row: Row<TData>; top: number; bottom: number }[] = [];
		body.querySelectorAll<HTMLElement>(':scope > tr[data-row-id]').forEach((el) => {
			const row = byId.get(el.dataset.rowId!);
			if (!row) return;
			const rect = el.getBoundingClientRect();
			if (row.depth === 0) groups.push({ row, top: rect.top, bottom: rect.bottom });
			else if (groups.length) groups[groups.length - 1].bottom = rect.bottom;
		});
		if (!groups.length) return null;
		// The gap the pointer is nearest: before group `gap`, or after the last.
		const found = groups.findIndex((g) => y < (g.top + g.bottom) / 2);
		const gap = found < 0 ? groups.length : found;
		const line = gap < groups.length ? groups[gap].top : groups[groups.length - 1].bottom;
		const staying = groups.filter((g) => !moving.has(g.row.id));
		const index = groups.slice(0, gap).filter((g) => !moving.has(g.row.id)).length;
		const after = [
			...staying.slice(0, index).map((g) => g.row.id),
			...groups.filter((g) => moving.has(g.row.id)).map((g) => g.row.id),
			...staying.slice(index).map((g) => g.row.id),
		];
		if (!staying.length || after.every((id, i) => id === groups[i].row.id)) return null;
		return index < staying.length
			? { target: staying[index].row, place: 'before' as const, line }
			: { target: staying[staying.length - 1].row, place: 'after' as const, line };
	};

	const startRowDrag = (e: PointerEvent & { currentTarget: EventTarget & HTMLTableElement }) => {
		const handle = (e.target as Element).closest('[data-row-handle]');
		if (
			!reorderShown ||
			!onRowReorder ||
			e.button !== 0 ||
			!handle ||
			!e.currentTarget.contains(handle)
		)
			return;
		const reorder = onRowReorder;
		const tr = handle.closest<HTMLTableRowElement>('tbody tr[data-row-id]');
		const body = tr?.parentElement;
		const box = wrap();
		const all = rows;
		const row = all.find((r) => r.id === tr?.dataset.rowId);
		if (!tr || !body || !box || !row) return;
		// No text selection, and no focus on the handle.
		e.preventDefault();
		// A selected row carries the page's other selected rows with it.
		const moving = row.getIsSelected()
			? all.filter((r) => r.depth === 0 && r.getIsSelected())
			: [row];
		const ids = new Set(moving.map((r) => r.id));
		const startX = e.clientX;
		const startY = e.clientY;
		const rect = tr.getBoundingClientRect();
		let moved = false;
		let lastY = startY;
		let frame = 0;
		let lastTime = 0;
		let target: ReturnType<typeof rowDropTarget> = null;
		// What scrolls the rows up and down: the table's own box when it
		// fills its parent, else the nearest scrolling ancestor, else the page.
		let scroller: HTMLElement | null = fill
			? box.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]')
			: null;
		for (
			let el = box.parentElement;
			!scroller && el && el !== document.body;
			el = el.parentElement
		) {
			const overflow = getComputedStyle(el).overflowY;
			if ((overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight)
				scroller = el;
		}
		const place = (clientY: number) => {
			// The copy stays over the rows: it stops at the first and the last.
			const bounds = body.getBoundingClientRect();
			const top = Math.min(
				Math.max(rect.top + clientY - startY, bounds.top),
				bounds.bottom - rect.height,
			);
			if (rowGhostRef) rowGhostRef.style.transform = `translateY(${top - rect.top}px)`;
			// The drop follows where the row is being carried, not where its
			// copy stops: held at the first row, the copy's middle is that row's
			// middle, which never read as "above it", so nothing could be
			// dropped first.
			target = rowDropTarget(body, rect.top + clientY - startY + rect.height / 2, ids);
			const line = dropLineRef;
			if (!line) return;
			const outer = box.getBoundingClientRect();
			line.style.display = target ? 'block' : 'none';
			if (target) {
				// 1px, over the rule between the two rows.
				line.style.top = `${Math.round(target.line) - 1}px`;
				line.style.left = `${outer.left}px`;
				line.style.width = `${outer.width}px`;
			}
		};
		// Near the top or bottom edge of what scrolls, it scrolls that way, so
		// a row can be carried to one that's out of view.
		const edgeScroll = (now: number) => {
			frame = requestAnimationFrame(edgeScroll);
			const dt = lastTime ? Math.min(now - lastTime, EDGE_SCROLL_MAX_DT) : 16;
			lastTime = now;
			const area = scroller?.getBoundingClientRect();
			const top = Math.max(area?.top ?? 0, 0);
			const bottom = Math.min(area?.bottom ?? window.innerHeight, window.innerHeight);
			const pull = (d: number) =>
				Math.min(1, Math.max(0, (EDGE_SCROLL_BAND - d) / EDGE_SCROLL_BAND));
			const speed = (d: number) => Math.round((EDGE_SCROLL_SPEED * pull(d) * dt) / 1000);
			const step =
				lastY - top < EDGE_SCROLL_BAND
					? -speed(lastY - top)
					: bottom - lastY < EDGE_SCROLL_BAND
						? speed(bottom - lastY)
						: 0;
			if (!step) return;
			if (scroller) scroller.scrollTop += step;
			else window.scrollBy(0, step);
			place(lastY);
		};
		const groupOf = (el: HTMLElement) => {
			// The row and the sub-rows under it.
			const out = [el];
			for (
				let next = el.nextElementSibling as HTMLElement | null;
				next;
				next = next.nextElementSibling as HTMLElement | null
			) {
				const r = all.find((x) => x.id === next!.dataset.rowId);
				if (!r || r.depth === 0) break;
				out.push(next);
			}
			return out;
		};
		const marked: HTMLElement[] = [];
		const onMove = (ev: PointerEvent) => {
			if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < DRAG_THRESHOLD) return;
			if (!moved) {
				moved = true;
				draggedRow = tr;
				const outer = box.getBoundingClientRect();
				body.querySelectorAll<HTMLElement>(':scope > tr[data-row-id]').forEach((el) => {
					if (ids.has(el.dataset.rowId!)) marked.push(...groupOf(el));
				});
				// The copy shows every carried row where it is: rows apart keep
				// the gap between them, and the grabbed one stays under the
				// pointer. A selection spread past 60% of the window is stacked
				// instead (the grabbed row first, so it always shows), cut short,
				// and says how many rows it carries.
				const boxes = marked.map((el) => el.getBoundingClientRect());
				const first = boxes[0]?.top ?? rect.top;
				const span = boxes.length ? boxes[boxes.length - 1].bottom - first : rect.height;
				const room = Math.max(rect.height, window.innerHeight * 0.6);
				const cut = span > room;
				if (cut) {
					const order = [tr, ...marked.filter((el) => el !== tr)];
					let at = 0;
					draggedRows = order.map((el) => {
						const height = el.getBoundingClientRect().height;
						const item = { el, top: at, height };
						at += height;
						return item;
					});
				} else {
					draggedRows = marked.map((el, i) => ({
						el,
						top: boxes[i].top - first,
						height: boxes[i].height,
					}));
				}
				// Marked before the copy renders: what draws the rows' fills reads
				// the mark in that same render.
				marked.forEach((el) => el.setAttribute('data-row-dragging', ''));
				// As wide as the table's visible box, the rows inside it scrolled
				// sideways as far as the table is.
				flushSync(() => {
					rowGhost = {
						top: cut ? rect.top : first,
						left: outer.left,
						width: outer.width,
						height: Math.min(span, room),
						count: moving.length,
						cut,
						ids: [...ids],
					};
				});

				frame = requestAnimationFrame(edgeScroll);
			}
			lastY = ev.clientY;
			place(lastY);
		};
		const detach = () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			window.removeEventListener('pointercancel', onCancel);
			window.removeEventListener('keydown', onKey, true);
			marked.forEach((el) => el.removeAttribute('data-row-dragging'));
			draggedRow = null;
			draggedRows = [];
			dragCleanup = null;
			rowGhost = null;
		};
		const onUp = () => {
			const drop = moved ? target : null;
			detach();
			if (!drop) return;
			const move = { rows: moving, target: drop.target, place: drop.place };
			// Sorted: the row drags as usual, and the drop asks about the sort.
			// The move waits for the answer.
			if (sorted) {
				pendingMove = move;
				sortAsk = true;
				return;
			}
			captureLayout();
			reorder(move);
		};
		const onCancel = () => detach();
		// Escape puts the row back.
		const onKey = (ev: KeyboardEvent) => {
			if (ev.key !== 'Escape') return;
			ev.preventDefault();
			ev.stopPropagation();
			detach();
		};
		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
		window.addEventListener('pointercancel', onCancel);
		window.addEventListener('keydown', onKey, true);
		dragCleanup = detach;
	};

	// A row moved from the keyboard keeps focus (its element is put back in
	// the page at its new place, which drops focus on the way) and keeps the
	// highlight.
	let refocusRow: string | null = null;
	$effect(() => {
		void commitKey;
		const id = refocusRow;
		if (id === null) return;
		refocusRow = null;
		const tr = wrap()?.querySelector<HTMLElement>(`tbody tr[data-row-id="${CSS.escape(id)}"]`);
		if (!tr) return;
		if (document.activeElement !== tr) tr.focus();
		// The highlight goes with it: the row stays lit, with its handle and
		// box, at its new place. (Left alone, the fill kept the old place: the
		// row that slid under a resting pointer, or none.)
		tr.dispatchEvent(new CustomEvent(TABLE_HIGHLIGHT_EVENT, { bubbles: true }));
	});

	// Where the carried box sits: 8px into the boxes' column, when only the
	// handles' column comes before it. -1 with no boxes there.
	const boxColumn = $derived(visible.findIndex((c) => c.id === 'select'));
	const boxAt = $derived(
		boxColumn === 0 ? 8 : boxColumn === 1 && visible[0].id === 'drag' ? HANDLE_WIDTH + 8 : -1,
	);
	// A frozen column's cells are opaque and cover the highlight behind the
	// table, so its box (or grip) is carried over them instead (PinnedMarkers).
	const boxPinned = $derived(boxAt >= 0 && pins.select?.side === 'left');
	const gripPinned = $derived(reorderShown && pins.drag?.side === 'left');

	// The column whose header menu is open. Its header stays pressed, as
	// every trigger does while its popup is open: the layer under the menu
	// takes the pointer off the table, and the header's hover fill went
	// out with it, leaving the menu hanging from an unmarked header.
	let heldHead = $state<string | null>(null);
	const onMenuOpenChange = (columnId: string, open: boolean) => {
		heldHead = open ? columnId : heldHead === columnId ? null : heldHead;
	};
	setHeaderMenuContext({
		get table() {
			return table as TanStackTable<unknown>;
		},
		get reorder() {
			return reorderColumns;
		},
		onMenuOpenChange,
	});
	// The row a right-click opened the menu for.
	const rowMenu = $derived(
		table.getAllLeafColumns().find((c) => c.columnDef.meta?.rowMenu)?.columnDef.meta?.rowMenu,
	);
	let menuRowId = $state<string | null>(null);
	let menuOpen = $state(false);
	const menuRow = $derived(menuRowId ? table.getCoreRowModel().rowsById[menuRowId] : undefined);

	// Where that header sits in the header row's gliding fill (a filled
	// table's headers draw their own, marked `data-held`).
	const heldAt = $derived(
		heldHead && !fill
			? (table
					.getHeaderGroups()
					.at(-1)
					?.headers.findIndex((h) => h.column.id === heldHead) ?? -1)
			: -1,
	);
	const heldHeadIndex = $derived(heldAt >= 0 ? heldAt : null);
	const selectedIndices = $derived(
		rows.flatMap((row, i) => (row.getIsSelected() && !rowGhost?.ids.includes(row.id) ? [i] : [])),
	);
	const tableStyle = $derived(
		sized
			? `min-width: ${
					(resizeColumns
						? table.getTotalSize()
						: Object.values(fitted ?? {}).reduce((sum, w) => sum + w, 0)) -
					(actionsShown && sizeClasses.variant === 'compact' ? ACTIONS_COMPACT_TRIM : 0)
				}px`
			: undefined,
	);
	const headStyle = (columnId: string, headerSize: number) => {
		const parts: string[] = [];
		// A column with no width of its own (one shown after the widths were
		// read) shares what's left with the flex one.
		if (
			sized &&
			columnId !== restId &&
			(resizeColumns
				? columnId in sizing || table.getColumn(columnId)?.columnDef.size !== undefined
				: fitted?.[columnId] !== undefined)
		) {
			const w = widthOf(columnId, headerSize);
			if (w !== undefined) parts.push(`width: ${w}px`);
		}
		const pinned = pinProps(pins[columnId]).style;
		if (pinned) parts.push(pinned);
		return parts.length ? parts.join('; ') : undefined;
	};
	// What upstream's effects without dependencies follow: anything that
	// redraws the table. Svelte redraws only what changed, so the effects
	// that read the DOM after every commit name what moves it.
	const commitKey = $derived([
		table.getState(),
		rows,
		drawn,
		layoutKey,
		loading,
		swapping,
		fitted,
		pinsKey,
		rowGhost,
		ghost,
		sizeClasses.variant,
	]);
</script>

<svelte:head>
	{#if pinnedLeft || pinnedRight}
		<!-- Svelte: a style in the head for upstream's hoisted <style href>, the same rules. A
		     dynamic element, as a literal <style> would take `{PIN_CSS}` as its CSS text. -->
		<svelte:element this={"style"} data-ff-data-table-pin>{PIN_CSS}</svelte:element>
	{/if}
</svelte:head>

{#snippet hoverMarker(i: number)}
	{@const row = rows[i]}
	{#snippet grip()}
		<HandleMarker top={alignTop} shown={!!row && row.depth === 0} />
	{/snippet}
	{#snippet box()}
		<SelectMarker
			top={alignTop}
			left={boxAt}
			shown={!!row && row.getCanSelect() && !row.getIsSelected() && !row.getIsSomeSelected()}
		/>
	{/snippet}
	{#if reorderShown && !gripPinned}{@render grip()}{/if}
	{#if boxAt >= 0 && !boxPinned}{@render box()}{/if}
	{#if pinMarkerHost && (gripPinned || boxPinned)}
		<div class="contents" {@attach portal(pinMarkerHost)}>
			<PinnedMarkers index={i} wrap={wrapEl}>
				{#if gripPinned}{@render grip()}{/if}
				{#if boxPinned}{@render box()}{/if}
			</PinnedMarkers>
		</div>
	{/if}
{/snippet}

{#snippet clearFilters()}
	<Button variant="ghost" size="compact" onclick={() => table.resetColumnFilters()}>
		{filterCount === 1 ? 'Clear filter' : 'Clear filters'}
	</Button>
{/snippet}

{#snippet tableEl()}
	<Table
		{size}
		{selectedIndices}
		snapKey={expandTick}
		fastSelection={dragSelecting}
		hideHeadHighlight={!!drag}
		{heldHeadIndex}
		onHighlightFrame={placeHoverFade}
		{selectionMirrors}
		hoverMarker={!loading && (reorderShown || boxAt >= 0) ? hoverMarker : undefined}
		data-row-reorder={reorderShown || undefined}
		onpointerdown={startRowDrag}
		aria-busy={loading || undefined}
		onkeydown={onBodyKeyDown}
		onpointerdowncapture={() => {
			keyedSincePointer = false;
		}}
		onkeydowncapture={(e: KeyboardEvent) => {
			if (e.key !== 'Escape') keyedSincePointer = true;
		}}
		class={cn(
			sized && 'table-fixed',
			// Most of the gap between box and text (8px of its 12) belongs to
			// the column after the boxes, not the boxes: its header fill then
			// starts 8px before the label instead of on it.
			'[&_[data-column-id=select]+[data-column-id]]:pl-2',
			// Measuring (see `natural`): every cell at its one-line width.
			// The rows being carried step back while their copy is out.
			// Important: a row keeps an inline opacity from its last animation,
			// which a plain rule here lost to (the rows stayed at full strength).
			'[&_tr[data-row-dragging]]:opacity-40!',
			// And a carried column's cells. A frozen cell dims its content
			// only: its own surface still has to cover what scrolls under it.
			'[&_td[data-column-dragging]:not(.sticky)]:opacity-40 [&_td.sticky[data-column-dragging]>*:not([aria-hidden])]:opacity-40',
			'[&[data-measuring]_:is(th,td)]:!w-auto [&[data-measuring]_:is(th,td)]:!max-w-none [&[data-measuring]_*]:!whitespace-nowrap',
			// The sub-row guides start from the first column's left padding.
			sizeClasses.variant === 'compact' ? '[--expander-pl:10px]' : '[--expander-pl:12px]',
			'[&_[data-column-id=select]+[data-column-id]]:[--expander-pl:8px]',
			className,
		)}
		style={tableStyle}
	>
		<TableHeader>
			{#each table.getHeaderGroups() as group (group.id)}
				<!-- Sticky header rows ride above the body rows (both z-10 by
				     default, and later rows would paint over earlier ones). -->
				<TableRow bind:ref={headRowRef} keepRule={fill} class={fill ? 'z-20' : undefined}>
					{#each group.headers as header, headerIndex (header.id)}
						{@const column = header.column}
						{@const meta = column.columnDef.meta}
						{@const columnSorted = column.getIsSorted()}
						{@const movable = reorderColumns && !header.isPlaceholder && canReorder(column)}
						{@const acts =
							movable ||
							column.getCanSort() ||
							(!!column.accessorFn &&
								((!!extras.canOpenFilter?.() && column.getCanFilter()) ||
									(column.getCanPin() && column.getIsPinned() !== 'right')))}
						{@const resizable = resizeColumns && column.getCanResize()}
						{@const label =
							meta?.label ??
							(typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id)}
						{@const dropSide =
							drag && drag.refId === column.id && drag.id !== column.id ? drag.place : undefined}
						{@const pin = pins[column.id]}
						<!-- A header takes the hover (the fill, the pointer, the lifted
						     label) only where a click on it does something: it moves,
						     sorts, or its menu has a filter or a freeze to offer. A
						     data column with none of those is a label. Headers that act
						     join the header row's gliding fill (a filled table's sticky
						     headers paint over it, so they keep a fill of their own). -->
						<TableHead
							colspan={header.colSpan}
							hoverIndex={!fill && acts ? headerIndex : undefined}
							data-held={heldHead === column.id || undefined}
							aria-sort={columnSorted === 'asc'
								? 'ascending'
								: columnSorted === 'desc'
									? 'descending'
									: undefined}
							data-column-id={column.id}
							data-reorderable={movable || undefined}
							data-drop={dropSide}
							data-dragging={drag?.id === column.id || undefined}
							onpointerdown={movable
								? (e: PointerEvent & { currentTarget: HTMLElement }) => startDrag(e, column.id)
								: undefined}
							onkeydown={movable
								? (e: KeyboardEvent & { currentTarget: HTMLElement }) => moveByKey(e, column.id)
								: undefined}
							onclick={(e: MouseEvent & { currentTarget: HTMLElement }) => {
								// The whole cell opens the header's menu, padding and the
								// space past the label included: a click anywhere else in
								// it goes to the header's button (shift kept, for a
								// multi-column sort).
								const target = e.target as Element;
								if (!e.currentTarget.contains(target)) return;
								if (target.closest('button, a, input, [role=checkbox], [data-resize-handle]'))
									return;
								const trigger = e.currentTarget.querySelector<HTMLButtonElement>(
									'button[aria-haspopup=menu]:not([aria-hidden])',
								);
								if (!trigger) return;
								const shiftKey = e.shiftKey;
								trigger.focus({ preventScroll: true });
								// After this click has finished: opened during it, the
								// menu would read the same click as one outside it and
								// close at once.
								setTimeout(() =>
									trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey })),
								);
							}}
							style={headStyle(column.id, header.getSize())}
							class={cn(
								// Headers step back to muted so the content leads.
								'group/th relative text-muted-foreground',
								pinProps(pin).className,
								// Filled, the header stays put while the rows scroll,
								// and once they do, a hairline separates it from the rows
								// passing under: the frozen columns' edge color (an 8%
								// tint of the text color), so every line that marks
								// content passing under something is the same one.
								fill && [
									'sticky top-0 bg-background',
									// The cell's own bottom border takes the color (the
									// row fades it over 80ms), under the boxes' column
									// too, which has no rule at rest. A shadow inside the
									// cell sat on top of that border: two lines, 2px.
									'group-data-scrolled/scroll:border-b-foreground/[0.08]!',
								],
								movable && 'touch-none select-none',
								// The dragged header steps back with its column while
								// their copy is out (see the cells' rule on the table).
								'data-dragging:[&>*:not([data-resize-handle],[aria-hidden])]:opacity-40',
								// A header that sorts or moves behaves like a ghost
								// Button: its label lifts from muted to foreground on
								// hover. Its fill is the header row's gliding one,
								// which Table turns --active while pressed: one surface.
								acts && 'cursor-pointer hover:text-foreground transition-colors duration-80',
								// Filled, the sticky header paints over that fill, so
								// the cell draws its own, the same way: --hover, then
								// --active, clear of the header's bottom line. Once it
								// drags, the ghost takes over and the slot stays empty.
								// A frozen header's own surface would cover it: that
								// one draws the fill in its pin layers below.
								fill &&
									!pin &&
									acts && [
										'after:pointer-events-none after:absolute after:inset-x-0 after:top-0 after:bottom-px after:-z-10 after:bg-transparent after:transition-[background-color] after:duration-80',
										'not-data-dragging:hover:after:bg-hover not-data-dragging:active:after:bg-active',
										// Its menu open: pressed until it closes.
										'data-held:after:bg-active!',
										PRESS_RADIUS[shape.variant],
									],
								meta?.className,
							)}
						>
							{#if pin}
								<PinLayers {pin}>
									<!-- Opaque, a pinned header covers the row's gliding
									     fill: it draws its own, the same way. -->
									{#if acts}
										<span
											class={cn(
												'absolute inset-x-0 top-0 bottom-px bg-transparent transition-[background-color] duration-80',
												'group-hover/th:bg-hover group-active/th:bg-active',
												// Its menu open: pressed until it closes.
												'group-data-held/th:bg-active!',
												fill ? PRESS_RADIUS_PINNED[shape.variant] : shape.bg,
											)}
										></span>
									{/if}
								</PinLayers>
							{/if}
							{#if header.isPlaceholder}
								<!-- nothing -->
							{:else if typeof column.columnDef.header === 'string' && column.accessorFn}
								<!-- A plain-text header on a data column gets the same
								     header as DataTableColumnHeader: its menu (sort,
								     filter, move, freeze) and, if it sorts, the arrow. -->
								<DataTableColumnHeader {column} title={column.columnDef.header} />
							{:else if typeof column.columnDef.header === 'string' && meta?.icon}
								<HeaderLabel icon={meta.icon} title={column.columnDef.header} />
							{:else}
								<FlexRender content={column.columnDef.header} context={header.getContext()} />
							{/if}
							{#if resizable}
								<ResizeHandle
									{label}
									width={header.getSize()}
									resizing={column.getIsResizing()}
									onStart={(e) => {
										// The flex column can render wider than its size (it
										// fills the box). Starting from its size would make
										// the first pixels of a drag do nothing, so it takes
										// its rendered width first.
										if (column.id === flexId) {
											const th = (e.currentTarget as HTMLElement).closest('th');
											const rendered = Math.round(th?.getBoundingClientRect().width ?? 0);
											if (rendered > header.getSize())
												table.setColumnSizing((old) => ({ ...old, [column.id]: rendered }));
										}
										header.getResizeHandler()(e);
									}}
									onReset={() => column.resetSize()}
									onStep={(delta, handle) => {
										// As a drag does: the flex column steps from the
										// width it shows, not the smaller size it holds.
										const rendered =
											column.id === flexId
												? Math.round(handle.closest('th')?.getBoundingClientRect().width ?? 0)
												: 0;
										const from = Math.max(header.getSize(), rendered);
										table.setColumnSizing((old) => ({
											...old,
											[column.id]: Math.max(Math.min(from, MIN_COLUMN_WIDTH), from + delta),
										}));
									}}
								/>
							{/if}
						</TableHead>
					{/each}
				</TableRow>
			{/each}
		</TableHeader>
		<TableBody>
			{#if loading}
				<!-- Loading: a page of rows the real rows' size, each cell holding a
				     skeleton bar in a reveal-swap (the reveal's delayed fade-in and
				     pulse). The rows that replace them draw their own fading
				     skeleton (see the swap below). -->
				{#each { length: skeletonRows }, i}
					<TableRow aria-hidden="true">
						{#each visible as column, c (column.id)}
							<TableCell
								data-column-id={column.id}
								class={cn('text-foreground', column.columnDef.meta?.className)}
							>
								<span class="reveal-swap">
									<CellSkeleton
										columnId={column.id}
										row={i}
										col={c}
										shape={shape.variant}
										compact={sizeClasses.variant === 'compact'}
									/>
								</span>
							</TableCell>
						{/each}
					</TableRow>
				{/each}
			{:else if rows.length > 0}
				{#each drawn as row, at (row.id)}
					<!-- Keyed by record, so state in a cell (an open row menu, a
					     consumer's own input, focus) stays with its row through a
					     sort, a search or a page turn. Its place among all the
					     rows, drawn or not yet. -->
					{@const i = drawn.length === rows.length ? at : rows.indexOf(row)}
					<DataTableBodyRow
						{table}
						{row}
						{i}
						selected={row.getIsSelected()}
						{pins}
						menuOpen={menuOpen && menuRowId === row.id}
						expanded={row.getIsExpanded()}
						grouped={(rows[i + 1]?.depth ?? 0) > 0}
						{expanderId}
						onToggleExpand={toggleExpanded}
						{onRowClick}
						{rowsFocusable}
						editable={!!onCellEdit}
						{sized}
						{alignTop}
						{swapping}
						compact={sizeClasses.variant === 'compact'}
						shapeVariant={shape.variant}
					/>
				{/each}
				{#if pendingRows > 0 && rowHeight > 0}
					<tr aria-hidden="true" data-row-spacer>
						<td colspan={columnCount} style="height: {pendingRows * rowHeight}px; padding: 0"></td>
					</tr>
				{/if}
			{:else}
				<!-- With filters set, the way back is taking one off: unless you
				     say otherwise, the body says so and offers to clear them. -->
				<TableEmpty
					columns={columnCount}
					rows={heldRows}
					title={empty?.title ?? 'No results'}
					description={empty?.description ??
						(filterCount > 0 ? 'Remove a filter to see more.' : undefined)}
					action={empty?.action ?? (filterCount > 0 ? clearFilters : undefined)}
				/>
			{/if}
		</TableBody>
	</Table>
{/snippet}

<!-- The library's ScrollArea: a table wider than its box scrolls
     sideways under the system's thumb (4px, low contrast, widening on
     hover; native scrolling on touch screens), and both edges fade
     while there's more to that side. Filled, it scrolls both ways
     under a sticky header. Its root clips, so a height that eases
     never flashes a scrollbar.
     isolate: its own stacking context, so the selection's fade bands
     (placeFadeBands) can sit behind the rows without leaving the box.
     Content fades while there's more to a side, at the line where it
     meets the pinned columns (the box's own edge when none are):
     scroll-fade-x's animated --sf-start / --sf-end, with the stops
     moved in by the pinned widths. The pinned cells themselves never
     fade. -->
<ScrollArea
	bind:ref={wrapEl}
	orientation={fill ? 'both' : 'horizontal'}
	data-ff-table=""
	data-no-row-hover={rowHoverOn ? undefined : ''}
	data-carry-box={boxPinned || undefined}
	data-carry-grip={gripPinned || undefined}
	class={cn('group/pin isolate w-full', fill && 'group/scroll min-h-0 flex-1')}
	style="--pin-l: {pinWidths.l}px; --pin-r: {pinWidths.r}px"
	viewportClassName={cn(
		'scroll-fade-x',
		// No rubber-banding sideways: past either end the browser slides
		// the whole content, frozen columns included, while what is
		// drawn over them from the box (the hover and selection fills,
		// the fades) stays put, so they came apart for the bounce. It
		// also keeps a hard swipe from going back a page.
		'overscroll-x-none',
		// Up and down too where the rows scroll inside the box: the
		// sticky header and what rides the scroll came apart the same
		// way. Only then: a table that doesn't scroll up and down must
		// still hand the wheel on to the page.
		fill && 'overscroll-y-none',
		(pinnedLeft || pinnedRight) &&
			'[mask-image:linear-gradient(to_right,#000_var(--pin-l),rgba(0,0,0,var(--sf-start))_var(--pin-l),#000_calc(var(--pin-l)+var(--scroll-fade-size)),#000_calc(100%-var(--pin-r)-var(--scroll-fade-size)),rgba(0,0,0,var(--sf-end))_calc(100%-var(--pin-r)),#000_calc(100%-var(--pin-r)))]! [-webkit-mask-image:linear-gradient(to_right,#000_var(--pin-l),rgba(0,0,0,var(--sf-start))_var(--pin-l),#000_calc(var(--pin-l)+var(--scroll-fade-size)),#000_calc(100%-var(--pin-r)-var(--scroll-fade-size)),rgba(0,0,0,var(--sf-end))_calc(100%-var(--pin-r)),#000_calc(100%-var(--pin-r)))]!',
	)}
>
	{#if rowMenu}
		<!-- Right-clicking a row (or Shift + F10 on a focused one) opens
		     its ⋯ menu's items at the pointer. The selection stays as it is.
		     The row stays named through the menu's exit, so its items don't
		     empty while it fades; only the row's lit state drops at once. -->
		<ContextMenu onOpenChange={(open: boolean) => (menuOpen = open)}>
			<ContextMenuTrigger
				class="contents"
				filter={(target: Element) => !!target.closest('tbody tr[data-row-id]')}
				oncontextmenu={(e: MouseEvent) => {
					const tr = (e.target as Element).closest<HTMLElement>('tbody tr[data-row-id]');
					menuRowId = tr?.dataset.rowId ?? null;
				}}
				onkeydown={(e: KeyboardEvent) => {
					// Only the keys that open the menu: naming the row on every
					// key re-rendered the table with each arrow press.
					if (e.key !== 'ContextMenu' && !(e.shiftKey && e.key === 'F10')) return;
					const tr = (e.target as Element).closest<HTMLElement>('tbody tr[data-row-id]');
					if (tr) menuRowId = tr.dataset.rowId ?? null;
				}}
			>
				{@render tableEl()}
			</ContextMenuTrigger>
			<ContextMenuContent class="w-56">
				{#if menuRow}{@render rowMenu(menuRow)}{/if}
			</ContextMenuContent>
		</ContextMenu>
	{:else}
		{@render tableEl()}
	{/if}
</ScrollArea>
{#if wrapEl}
	<!-- Cut off at the header's bottom: the scroll fade's mask thins the
	     header's last cell before a frozen column too, and a selected
	     row passing under it showed its band through that cell. -->
	<div
		{@attach portal(wrapEl)}
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 -z-[1] overflow-hidden [clip-path:inset(var(--ff-head,0px)_0_0_0)]"
	>
		<div class="ff-ride absolute inset-0">
			<div bind:this={fadeHostRef}></div>
			<!-- The hovered row's band: one pair, moved with the highlight. -->
			<div bind:this={hoverFadeRef} data-row-hover="" class="absolute inset-x-0 top-0 opacity-0">
				<div
					class="ff-fade-l absolute inset-y-0 left-(--pin-l,0px) w-(--ff-fade,48px)"
					style="background: linear-gradient(to right, var(--hover), transparent)"
				></div>
				<div
					class="ff-fade-r absolute inset-y-0 right-(--pin-r,0px) w-(--ff-fade,48px)"
					style="background: linear-gradient(to left, var(--hover), transparent)"
				></div>
			</div>
		</div>
	</div>
	<!-- The row highlight over the frozen columns. Frozen cells are
	     opaque once content passes under them, so they hide the
	     gliding fill behind the table; a fill of their own could only
	     fade in place, row by row, while the rest of the row glided.
	     This one sits over them (a 4% tint, above the rows at z-10 and
	     under a raised editor at z-30), takes the highlight's place,
	     height and opacity each frame, and shows only while its side
	     is frozen over content (the pin's own 2px scroll range). -->
	<div
		{@attach portal(wrapEl)}
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 z-[11] overflow-hidden"
	>
		<!-- The box and grip the highlight carries over the frozen
		     columns, first: the fills below draw over it as they draw
		     over a row's own box, and the bottom fade covers it as it
		     covers the row. Cut off at the header's bottom. -->
		<div
			data-pin-marker-band=""
			class="absolute inset-0 [clip-path:inset(var(--ff-head,0px)_0_0_0)]"
		>
			<div class="ff-ride absolute inset-0">
				<div bind:this={pinMarkerRef} class="absolute inset-x-0 top-0 opacity-0">
					<div
						bind:this={pinMarkerHost}
						class="absolute inset-y-0 left-(--ff-inset-l,0px) w-[calc(var(--pin-l,0px)-var(--ff-inset-l,0px))] overflow-hidden"
					></div>
				</div>
			</div>
		</div>
		{#if fill}
			<!-- Filled, the rows scroll inside the box: while there are more
			     under its bottom edge they fade into the page there, over a
			     hairline in the frozen edge's color, as the header's shows
			     once rows have passed under it. Over the frozen columns too. -->
			<div
				class="absolute inset-x-0 bottom-0 h-(--ff-fade,48px) opacity-0 transition-opacity duration-80 group-data-more-below/scroll:opacity-100"
			>
				<div class="absolute inset-0 bg-linear-to-t from-background to-transparent"></div>
				<div class="absolute inset-x-0 bottom-0 h-px bg-foreground/[0.08]"></div>
			</div>
			<!-- The selection and hover fills over that fade, between the
			     frozen columns (theirs are drawn above it already): only the
			     rows' content fades, a selected row keeps its fill. Masked
			     by the fade's own gradient, so the copy comes in as the fill
			     under the fade goes out and the two add up to one. -->
			<div
				class="absolute inset-0 opacity-0 transition-opacity duration-80 group-data-more-below/scroll:opacity-100 [clip-path:inset(0_var(--pin-r,0px)_0_var(--pin-l,0px))] [mask-image:linear-gradient(to_top,black,transparent)] [mask-position:bottom] [mask-repeat:no-repeat] [mask-size:100%_var(--ff-fade,48px)]"
			>
				<div class="ff-ride absolute inset-0">
					<div bind:this={bottomFillHostRef}></div>
					<div
						bind:this={bottomHoverRef}
						data-row-hover=""
						class="absolute inset-x-0 top-0 bg-hover opacity-0"
					></div>
				</div>
			</div>
		{/if}
		<!-- The selection, under the hover as it is behind the table:
		     Table's own fills again, so a row selected between two
		     others merges into them here as it does in the columns
		     that scroll, and a run's rounded ends are the same ones.
		     (A fill per frozen cell could only switch on.) -->
		<div
			class="ff-pinhover-l absolute bottom-0 left-(--ff-inset-l,0px) top-(--ff-head,0px) w-[calc(var(--pin-l,0px)-var(--ff-inset-l,0px))] overflow-hidden"
		>
			<div class="ff-ride absolute inset-0">
				<div bind:this={mirrorLeft} data-pin-mirror="left" class="absolute left-0 top-0 h-0"></div>
			</div>
		</div>
		<div
			class="ff-pinhover-r absolute bottom-0 right-(--ff-inset-r,0px) top-(--ff-head,0px) w-[calc(var(--pin-r,0px)-var(--ff-inset-r,0px))] overflow-hidden"
		>
			<div class="ff-ride absolute inset-0">
				<div
					bind:this={mirrorRight}
					data-pin-mirror="right"
					class="absolute left-0 top-0 h-0"
				></div>
			</div>
		</div>
		<!-- Cut off at the header's bottom, which the rows scroll under. -->
		<div class="absolute inset-0 [clip-path:inset(var(--ff-head,0px)_0_0_0)]">
			<div class="ff-ride absolute inset-0">
				<div bind:this={pinHoverRef} data-row-hover="" class="absolute inset-x-0 top-0 opacity-0">
					<div
						class={cn(
							'ff-pinhover-l absolute inset-y-0 left-(--ff-inset-l,0px) w-[calc(var(--pin-l,0px)-var(--ff-inset-l,0px))] bg-hover',
							PIN_RADIUS.left[shape.variant],
						)}
					></div>
					<div
						class={cn(
							'ff-pinhover-r absolute inset-y-0 right-(--ff-inset-r,0px) w-[calc(var(--pin-r,0px)-var(--ff-inset-r,0px))] bg-hover',
							PIN_RADIUS.right[shape.variant],
						)}
					></div>
				</div>
			</div>
		</div>
	</div>
{/if}
{#if reorderShown}
	<Dialog
		open={sortAsk}
		onOpenChange={(open: boolean) => {
			sortAsk = open;
			if (!open) pendingMove = null;
		}}
	>
		<DialogContent size="sm">
			<DialogHeader>
				<DialogTitle>Remove sorting?</DialogTitle>
				<DialogDescription>Rows can only be moved while the table isn't sorted.</DialogDescription>
			</DialogHeader>
			<DialogFooter>
				<DialogClose>
					{#snippet render(props)}<Button variant="ghost" {...props}>Cancel</Button>{/snippet}
				</DialogClose>
				<Button
					onclick={() => {
						// The rows slide from their sorted places to their own,
						// and a row that was dropped lands beside the row it
						// was dropped on.
						const move = pendingMove;
						pendingMove = null;
						captureLayout();
						table.setSorting([]);
						if (move) onRowReorder?.(move);
						sortAsk = false;
					}}
				>
					Remove sorting
				</Button>
			</DialogFooter>
		</DialogContent>
	</Dialog>
{/if}
{#if rowGhost}
	<!-- Over the page while a row is carried: the grabbing cursor
	     everywhere, and no row lights under the pointer. A layer,
	     not `cursor` on the root or `pointer-events` on the table:
	     both are inherited, so setting them restyled every element
	     under them at each end of the drag. -->
	<div
		{@attach portal(document.body)}
		aria-hidden="true"
		class="fixed inset-0 z-[var(--z-popover,60)] cursor-grabbing"
	></div>
	<!-- The carried rows at 80%; each block of them draws its own
	     lifted surface (GHOST_BLOCK), so a gap between rows apart
	     stays clear. -->
	<div
		{@attach portal(document.body)}
		bind:this={rowGhostRef}
		aria-hidden="true"
		inert
		class="pointer-events-none fixed z-[var(--z-popover,60)] overflow-hidden opacity-80"
		style="top: {rowGhost.top}px; left: {rowGhost.left}px; width: {rowGhost.width}px; height: {rowGhost.height}px"
	>
		<div data-row-ghost-row="" class="absolute inset-0"></div>
		{#if rowGhost.cut}
			<!-- Only where the copy can't show them all. -->
			<span
				class={cn(
					'absolute right-2 bottom-2 z-20 bg-foreground px-1.5 text-background tabular-nums',
					sizeClasses.type.caption,
					shape.variant === 'sharp' ? 'rounded-[1px]' : 'rounded-full',
				)}
			>
				{rowGhost.count} rows
			</span>
		{/if}
	</div>
	<div
		{@attach portal(document.body)}
		bind:this={dropLineRef}
		aria-hidden="true"
		class="pointer-events-none fixed z-[var(--z-popover,60)] hidden h-px bg-[var(--fluid-accent,#6B97FF)]"
	></div>
{/if}
{#if ghost}
	<!-- Over the page while a column is carried, as for a row: the
	     grabbing cursor everywhere, and nothing lights under it. -->
	<div
		{@attach portal(document.body)}
		aria-hidden="true"
		class="fixed inset-0 z-[var(--z-popover,60)] cursor-grabbing"
	></div>
	<!-- The carried header at 80%, on the lifted surface a carried
	     row has (GHOST_BLOCK). -->
	<div
		{@attach portal(document.body)}
		bind:this={ghostRef}
		aria-hidden="true"
		inert
		class="pointer-events-none fixed z-[var(--z-popover,60)] overflow-hidden opacity-80"
		style="top: {ghost.top}px; left: {ghost.left}px; width: {ghost.width}px; height: {ghost.height}px"
	>
		<div data-column-ghost="" class={cn(GHOST_BLOCK, 'inset-y-0', shape.bg)}></div>
	</div>
	<div
		{@attach portal(document.body)}
		bind:this={columnLineRef}
		aria-hidden="true"
		class="pointer-events-none fixed z-[var(--z-popover,60)] hidden w-px bg-[var(--fluid-accent,#6B97FF)]"
		style="top: {ghost.top}px; height: {ghost.column}px"
	></div>
{/if}
