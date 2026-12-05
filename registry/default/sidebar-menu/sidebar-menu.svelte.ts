// Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ 033f95e7
// Svelte: the components are one .svelte file each; this file keeps the menu scope, the row
// hook, the contexts and the shared class helpers.
import { getContext, setContext, untrack, type Snippet } from 'svelte';
import type {
	HTMLAnchorAttributes,
	HTMLAttributes,
	HTMLButtonAttributes,
	HTMLLiAttributes,
} from 'svelte/elements';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '#lib/utils.js';
import type { SizeVariant } from '#lib/size-context/index.js';
import {
	useFluidHover,
	useFluidHoverSelect,
	type FluidHoverActiveStore,
	type ItemRect,
} from '#lib/hooks/use-fluid-hover.svelte.js';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { SlotRender } from '#lib/components/ui/sidebar-core/index.js';

// ─── Menu scope ──────────────────────────────────────────────────────────────
//
// One scope per SidebarMenu tree: a single fluid-hover system plus the
// traveling overlays — hover background, active background(s), focus ring —
// that glide between every visible row, sub-menu rows included, so the hover
// moves from a parent into its children as one continuous piece. Sub rows
// live inside positioned ancestors, so their rects are accumulated into the
// menu's own coordinate space by the fluid hover hook. The active background
// stays one per level (the root rows, and each sub-menu) so a current section
// and the current page inside it can both be lit, exactly as before.

export interface MenuScopeValue {
	registerRow: (el: HTMLElement) => () => void;
	setRowButton: (row: HTMLElement, button: HTMLElement | null) => void;
	setRowActive: (row: HTMLElement, active: boolean) => void;
	/** The hovered row is `orderedRows[activeStore.get()]`. Rows read it
	 *  through `useFluidHoverSelect`, so a hover change re-renders the row it
	 *  left and the row it reached instead of every row in the menu. */
	activeStore: FluidHoverActiveStore;
	orderedRows: HTMLElement[];
	/** Every visible active row, in DOM order — a parent section marker and
	 *  the current row inside its sub-tree can be active at once. */
	activeRows: HTMLElement[];
	firstRowEl: HTMLElement | null;
	hasActive: boolean;
	/** A sub-menu toggled: rows changed visibility in place, so hover targets
	 *  and the visible active set must be recomputed. */
	refreshVisibility: () => void;
}

const MENU_SCOPE = Symbol('MenuScopeContext');

export function setMenuScopeContext(value: MenuScopeValue) {
	setContext(MENU_SCOPE, value);
}

export function useMenuScopeContext(): MenuScopeValue | null {
	return getContext<MenuScopeValue | undefined>(MENU_SCOPE) ?? null;
}

export interface MenuItemContextValue {
	/** Svelte: the row's <li>, once it is in the DOM (React: a ref). */
	rowEl: HTMLLIElement | null;
	/** Attachment for the row's <li> — also replays the row's active flag
	 *  to the scope, covering the windows where the ref is detached. */
	attachRow: (node: HTMLLIElement) => () => void;
	isHovered: boolean;
	isActiveRow: boolean;
	/** True inside SidebarMenuSubItem — actions center on the shorter row. */
	isSubRow: boolean;
	setActive: (active: boolean) => void;
	setButtonEl: (el: HTMLElement | null) => void;
	/** Trailing controls on this row, registered by the action / badge parts.
	 *  The button turns them into an exact padding-right reservation. */
	actionCount: number;
	actionsShowOnHover: boolean;
	hasBadge: boolean;
	setActions: (count: number, showOnHover: boolean) => void;
	setHasBadge: (hasBadge: boolean) => void;
	/** True while one of the row's actions has its popup open: the row keeps
	 *  its hover gutter and the actions stay shown. */
	actionOpen: boolean;
	onActionToggle: (open: boolean) => void;
}

const MENU_ITEM = Symbol('MenuItemContext');

export function setMenuItemContext(value: MenuItemContextValue) {
	setContext(MENU_ITEM, value);
}

export function useMenuItemContext(): MenuItemContextValue | null {
	return getContext<MenuItemContextValue | undefined>(MENU_ITEM) ?? null;
}

/** Inside a SidebarMenuActions cluster, where each action flows in the
 *  wrapper's row instead of positioning itself.
 *  Svelte: the cluster counts its actions as they mount (upstream counts its children). */
export interface MenuActionsCluster {
	register: () => () => void;
}

const MENU_ACTIONS_CLUSTER = Symbol('MenuActionsClusterContext');

export function setMenuActionsClusterContext(value: MenuActionsCluster) {
	setContext(MENU_ACTIONS_CLUSTER, value);
}

export function useMenuActionsClusterContext(): MenuActionsCluster | null {
	return getContext<MenuActionsCluster | undefined>(MENU_ACTIONS_CLUSTER) ?? null;
}

/** True while the element sits inside a collapsed sub-tree — clipped away,
 *  so it must be invisible to hover, highlights, and keyboard order. Rows
 *  stay registered either way: unregistering on every toggle would churn the
 *  fluid hover measurements and blink the overlays. */
function rowHidden(el: HTMLElement) {
	return el.closest('[data-sidebar="menu-sub"][data-state="closed"]') !== null;
}

/** True for a disabled row: it stays in the list (and in the layout) but is
 *  never lit, never takes a routed click, and is skipped by the keyboard.
 *  The hook registers the row's button (falling back to the row itself), so
 *  check the element first, then a button directly inside it. A sub-row's
 *  anchor carries aria-disabled instead of `disabled`. */
const DISABLED_CONTROL = ':disabled, [aria-disabled="true"]';
function rowDisabled(el: HTMLElement) {
	return (
		el.matches(DISABLED_CONTROL) ||
		el.querySelector(
			`:scope > [data-sidebar="menu-button"]:is(${DISABLED_CONTROL}), :scope > [data-sidebar="menu-sub-button"]:is(${DISABLED_CONTROL})`,
		) !== null
	);
}

/** Hidden or disabled: what hover, highlights, and the keyboard skip. */
function rowSkipped(el: HTMLElement) {
	return rowHidden(el) || rowDisabled(el);
}

/** Stable keys for the per-level active overlays: one id per sub-menu <ul>
 *  (or the menu root), so the active background glides when the active row
 *  moves within its level instead of remounting. The root level is 0 in
 *  every menu (sub-menu ids start at 1): rows register before the menu's
 *  own ref attaches, so the root can't be looked up by element. */
const ROOT_LEVEL_ID = 0;
let overlayGroupSeq = 0;
const overlayGroupIds = new WeakMap<Element, number>();
function overlayGroupId(el: Element) {
	let id = overlayGroupIds.get(el);
	if (id === undefined) {
		id = ++overlayGroupSeq;
		overlayGroupIds.set(el, id);
	}
	return id;
}

function byDomOrder(a: HTMLElement, b: HTMLElement) {
	return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

function sameElements(a: HTMLElement[], b: HTMLElement[]) {
	return a.length === b.length && a.every((el, i) => el === b[i]);
}

/** What the overlays need to know about a row, read from the DOM when the
 *  row set syncs rather than during render: its level's overlay id (the
 *  root, or the sub-menu it sits in) and whether it was registered without a
 *  button (so the hook measured its whole <li>). */
interface RowInfo {
	levelId: number;
	buttonless: boolean;
}

function sameRowInfo(a: Map<HTMLElement, RowInfo>, b: Map<HTMLElement, RowInfo>) {
	if (a.size !== b.size) return false;
	for (const [row, info] of b) {
		const prev = a.get(row);
		if (!prev || prev.levelId !== info.levelId || prev.buttonless !== info.buttonless) return false;
	}
	return true;
}

function sameRect(a: ItemRect | null, b: ItemRect | null) {
	if (a === b) return true;
	if (!a || !b) return false;
	return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;
}

/** An overlay's target as of its last change, and whether that change moved
 *  it to a different row (spring) or only moved its row (snap). */
interface OverlayTarget {
	row: HTMLElement | null;
	rect: ItemRect | null;
	rowChanged: boolean;
}

const NO_TARGET: OverlayTarget = { row: null, rect: null, rowChanged: false };

function retarget(prev: OverlayTarget, row: HTMLElement | null, rect: ItemRect | null) {
	if (prev.row === row && sameRect(prev.rect, rect)) return prev;
	return { row, rect, rowChanged: prev.row !== row };
}

/** retarget over the keyed active overlays; the same map when none moved. */
function retargetAll(
	prev: Map<string, OverlayTarget>,
	next: { key: string; row: HTMLElement; rect: ItemRect }[],
) {
	let changed = prev.size !== next.length;
	const out = new Map<string, OverlayTarget>();
	for (const { key, row, rect } of next) {
		const before = prev.get(key);
		const after = retarget(before ?? NO_TARGET, row, rect);
		if (after !== before) changed = true;
		out.set(key, after);
	}
	return changed ? out : prev;
}

/** Svelte: what SidebarMenu draws as the overlays, read where they render. */
export interface MenuOverlays {
	isMeasured: boolean;
	session: number;
	activeRects: { key: string; rect: ItemRect; row: HTMLElement; rowChanged: boolean }[];
	hoverRect: ItemRect | null;
	hoverRowChanged: boolean;
	focusRect: ItemRect | null;
	focusRowChanged: boolean;
}

interface MenuScope {
	value: MenuScopeValue;
	/** Svelte: DOM event attributes for the menu's <ul> (React's onFocus/onBlur bubble, so
	 *  they are focusin/focusout here). */
	containerProps: {
		onmouseenter: () => void;
		onmousemove: (e: MouseEvent) => void;
		onmouseleave: () => void;
		/** A click between rows lands on the highlighted row's button. */
		onclick: (e: MouseEvent) => void;
		onfocusin: (e: FocusEvent) => void;
		onfocusout: (e: FocusEvent) => void;
		onpointerdown: () => void;
		onkeydown?: (e: KeyboardEvent) => void;
	};
	overlays: MenuOverlays;
}

interface MenuScopeOptions {
	/** Draw the traveling keyboard focus ring. Off, keyboard focus moves the
	 *  hover background only — for menus whose rows are the whole surface,
	 *  like a settings dialog's section list. @default true */
	focusRing?: boolean;
}

/** Svelte: `container` and `options` are getters; `value` and `overlays` are live views. */
export function useMenuScope(
	container: () => HTMLElement | null,
	options: () => MenuScopeOptions = () => ({}),
): MenuScope {
	const hover = useFluidHover(container, () => ({ isItemDisabled: rowSkipped }));

	const rows = new Set<HTMLElement>();
	const rowButtons = new Map<HTMLElement, HTMLElement>();
	const activeMap = new Map<HTMLElement, boolean>();
	let orderedRows = $state.raw<HTMLElement[]>([]);
	// syncRows keeps this current the moment the row set changes; the state
	// above follows on the next render.
	let orderedRowsNow: HTMLElement[] = [];
	let rowInfo = $state.raw<Map<HTMLElement, RowInfo>>(new Map());
	let registeredCount = 0;
	let activeRows = $state.raw<HTMLElement[]>([]);
	let focusedRowEl = $state.raw<HTMLElement | null>(null);

	const recomputeActive = () => {
		const next = orderedRowsNow.filter((el) => activeMap.get(el) && !rowSkipped(el));
		if (
			!sameElements(
				untrack(() => activeRows),
				next,
			)
		)
			activeRows = next;
	};

	const rowButton = (row: HTMLElement) =>
		rowButtons.get(row) ??
		row.querySelector<HTMLElement>(
			':scope > [data-sidebar="menu-button"], :scope > [data-sidebar="menu-sub-button"]',
		);

	// Rows register by element; indexes are derived from DOM order so consumers
	// never pass an index prop and conditional rows just work. The fluid hover
	// system measures the row's BUTTON, not the <li>: a row hosting an expanded
	// sub-tree is a tall <li>, and hit-testing against that whole box would hand
	// the sub-tree's gaps and gutter to the parent — the button strip is the
	// only part that is really "the row".
	const syncRows = () => {
		const sorted = [...rows].sort(byDomOrder);
		// The ref updates synchronously (not just at the next render): callers in
		// the same commit — a row registering, its button turning active — must
		// see the row set they just changed, or the first recompute of a mount
		// filters every row out against the previous render's empty list.
		orderedRowsNow = sorted;
		if (
			!sameElements(
				untrack(() => orderedRows),
				sorted,
			)
		)
			orderedRows = sorted;
		// Every active row gets its own background, keyed by the row's level
		// (root, or its sub-menu): see activeRects below.
		const info = new Map<HTMLElement, RowInfo>();
		for (const el of sorted) {
			const sub = el.closest('[data-sidebar="menu-sub"]');
			info.set(el, {
				levelId: sub ? overlayGroupId(sub) : ROOT_LEVEL_ID,
				buttonless: !rowButton(el),
			});
		}
		if (
			!sameRowInfo(
				untrack(() => rowInfo),
				info,
			)
		)
			rowInfo = info;
		sorted.forEach((el, i) => hover.registerItem(i, rowButton(el) ?? el));
		for (let i = sorted.length; i < registeredCount; i++) {
			hover.registerItem(i, null);
		}
		registeredCount = sorted.length;
		recomputeActive();
	};

	const registerRow = (el: HTMLElement) => {
		rows.add(el);
		syncRows();
		return () => {
			rows.delete(el);
			rowButtons.delete(el);
			activeMap.delete(el);
			syncRows();
		};
	};

	const setRowButton = (row: HTMLElement, button: HTMLElement | null) => {
		if (button) rowButtons.set(row, button);
		else rowButtons.delete(row);
		// The button is the row's measured element, so a button arriving after
		// its row registered must re-sync what the fluid hover system observes.
		syncRows();
	};

	const setRowActive = (row: HTMLElement, active: boolean) => {
		activeMap.set(row, active);
		recomputeActive();
	};

	const refreshVisibility = () => {
		recomputeActive();
		// A hover riding a row that just collapsed away has nothing under it.
		hover.setActiveIndex((prev) => {
			const row = prev !== null ? orderedRowsNow[prev] : undefined;
			return row && rowSkipped(row) ? null : prev;
		});
	};

	// The hook measures each row's button, so a rect is the button strip. A
	// row registered without one was measured as its whole <li> — which grows
	// when it hosts an expanded sub-menu — so that rect is clamped to 48px
	// (the tallest row, size="lg"): the highlight can never cover an expanded
	// sub-tree.
	const overlayRect = (row: HTMLElement | null): ItemRect | null => {
		if (!row) return null;
		const idx = orderedRows.indexOf(row);
		const rect = idx === -1 ? null : hover.itemRects[idx];
		if (!rect) return null;
		return rowInfo.get(row)?.buttonless ? { ...rect, height: Math.min(rect.height, 48) } : rect;
	};

	// While a popup anchored in the sidebar is open (a row action's or the
	// header/footer rows' dropdown), hover tracking freezes across every menu
	// scope — otherwise a non-modal popup lets rows underneath keep
	// highlighting. Popup triggers are detected by the primitives' open
	// attributes (Radix data-state, Base UI data-popup-open); collapsible rows
	// only set aria-expanded, so they never match.
	const popupOpen = () => {
		const el = container();
		if (!el) return false;
		const root = el.closest('[data-slot="sidebar-wrapper"]') ?? el;
		return !!root.querySelector(
			'[data-sidebar="menu-button"][data-state="open"], [data-sidebar="menu-button"][data-popup-open], [data-sidebar="menu-action"][data-state="open"], [data-sidebar="menu-action"][data-popup-open]',
		);
	};

	const onmousemove = (e: MouseEvent) => {
		if (popupOpen()) return;
		hover.handlers.onmousemove(e);
	};

	const onfocusin = (e: FocusEvent) => {
		const target = e.target as HTMLElement;
		// Only the row's main button drives the traveling highlight and ring —
		// actions keep their own static focus rings.
		if (!target.closest('[data-sidebar="menu-button"],[data-sidebar="menu-sub-button"]')) return;
		const row = target.closest(
			'[data-sidebar="menu-item"],[data-sidebar="menu-sub-item"]',
		) as HTMLElement | null;
		if (!row) return;
		const idx = orderedRowsNow.indexOf(row);
		if (idx === -1) return;
		hover.setActiveIndex(idx);
		focusedRowEl = target.matches(':focus-visible') ? row : null;
	};

	const onpointerdown = () => {
		focusedRowEl = null;
	};

	const onfocusout = (e: FocusEvent) => {
		if (container()?.contains(e.relatedTarget as Node)) return;
		focusedRowEl = null;
		hover.setActiveIndex(null);
	};

	// Arrow/Home/End over every button in DOM order, sub rows included — only
	// the root scope binds it so nested scopes don't double-handle.
	const onkeydown = (e: KeyboardEvent) => {
		if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
		const el = container();
		if (!el) return;
		const items = Array.from(
			el.querySelectorAll<HTMLElement>(
				'[data-sidebar="menu-button"], [data-sidebar="menu-sub-button"]',
			),
		).filter((item) => !item.closest('[data-sidebar="menu-sub"][data-state="closed"]'));
		const currentIdx = items.indexOf(e.target as HTMLElement);
		if (currentIdx === -1) return;
		e.preventDefault();
		// Keep handled arrows from also reaching window-level listeners (the
		// docs site's ←/→ page navigation) — same rule as AskUserQuestions.
		e.stopPropagation();
		if (e.key === 'Home') items[0]?.focus();
		else if (e.key === 'End') items[items.length - 1]?.focus();
		else {
			const next = ['ArrowDown', 'ArrowRight'].includes(e.key)
				? (currentIdx + 1) % items.length
				: (currentIdx - 1 + items.length) % items.length;
			items[next]?.focus();
		}
	};

	const hoveredRowEl = $derived(
		hover.activeIndex !== null ? (orderedRows[hover.activeIndex] ?? null) : null,
	);

	const value: MenuScopeValue = {
		registerRow,
		setRowButton,
		setRowActive,
		activeStore: hover.activeStore,
		get orderedRows() {
			return orderedRows;
		},
		get activeRows() {
			return activeRows;
		},
		get firstRowEl() {
			return orderedRows[0] ?? null;
		},
		get hasActive() {
			return activeRows.length > 0;
		},
		refreshVisibility,
	};

	// A rect change has two causes with two right answers. The highlight moving
	// to a DIFFERENT row springs — that's the glide. The same row itself moving
	// — a sibling sub-tree collapsing above reflows every row below on every
	// frame of its own spring — must snap, or the overlay chases the row it is
	// sitting on with a trailing second spring. Each overlay keeps its target
	// as of its last change, and which kind of change that was; updated during
	// render, so the render that moves an overlay already carries the answer.
	// Svelte: "during render" is the derived below, which keeps the last targets in a plain
	// variable.
	let targets: {
		hover: OverlayTarget;
		focus: OverlayTarget;
		actives: Map<string, OverlayTarget>;
	} = { hover: NO_TARGET, focus: NO_TARGET, actives: new Map() };
	const overlays = $derived.by<MenuOverlays>(() => {
		// Every active row gets its own background — the buttons' own text styling
		// already lights each active row, so the overlays must match. Keys are the
		// row's level (root, or its sub-menu) plus its occurrence within that
		// level: the usual case — one active per level, e.g. a current section
		// marker plus the current page inside its sub-tree — keeps a stable key,
		// so the background GLIDES when the selection moves instead of remounting.
		const levelOccurrence = new Map<number, number>();
		const activeRects: { key: string; rect: ItemRect; row: HTMLElement }[] = [];
		for (const row of activeRows) {
			const levelId = rowInfo.get(row)?.levelId;
			if (levelId === undefined) continue;
			const occurrence = levelOccurrence.get(levelId) ?? 0;
			levelOccurrence.set(levelId, occurrence + 1);
			const rect = overlayRect(row);
			if (rect) activeRects.push({ key: `${levelId}:${occurrence}`, rect, row });
		}
		const hoverRect = overlayRect(hoveredRowEl);
		const focusRect = (options().focusRing ?? true) ? overlayRect(focusedRowEl) : null;
		const hoverTarget = retarget(targets.hover, hoveredRowEl, hoverRect);
		const focusTarget = retarget(targets.focus, focusedRowEl, focusRect);
		const activeTargets = retargetAll(targets.actives, activeRects);
		targets = { hover: hoverTarget, focus: focusTarget, actives: activeTargets };
		return {
			isMeasured: hover.isMeasured,
			session: hover.session,
			activeRects: activeRects.map((a) => ({
				...a,
				rowChanged: activeTargets.get(a.key)?.rowChanged ?? false,
			})),
			hoverRect,
			hoverRowChanged: hoverTarget.rowChanged,
			focusRect,
			focusRowChanged: focusTarget.rowChanged,
		};
	});

	return {
		value,
		containerProps: {
			onmouseenter: () => hover.handlers.onmouseenter(),
			onmousemove,
			onmouseleave: () => hover.handlers.onmouseleave(),
			onclick: (e) => hover.handlers.onclick(e),
			onfocusin,
			onfocusout,
			// Pointer interaction switches modality back to pointer. Clicking the
			// already-focused row never re-fires focus, so without this the
			// keyboard ring would stick until focus left the menu.
			onpointerdown,
			onkeydown,
		},
		get overlays() {
			return overlays;
		},
	};
}

// ─── SidebarMenuItem / SidebarMenuSubItem ────────────────────────────────────

/** Svelte: the row's state, for SidebarMenuItem and SidebarMenuSubItem. The <li> joins the
 *  scope through `attachRow`, an attachment. */
export function useMenuRow(isSubRow = false): MenuItemContextValue {
	const scope = useMenuScopeContext();

	// The button's setActive effect can fire while this row's <li> ref is
	// detached: a child's layout effects run before its parent's ref attaches
	// — at mount, and on EVERY re-render whose inline ref identity changes
	// (React detaches the old callback, nulling the ref, before the layout
	// phase). The flag holds the truth through that window, and attachRow
	// re-syncs the scope whenever the <li> lands.
	let activeFlag = false;

	// The <li> as state too, for the render's "am I the hovered / an active
	// row" checks against the scope's elements.
	let rowEl = $state.raw<HTMLLIElement | null>(null);

	/** The <li>'s attachment: registers the row, tracks the element and replays the active
	 *  flag the scope may have missed while it was detached. */
	const attachRow = (node: HTMLLIElement) => {
		rowEl = node;
		const unregister = scope?.registerRow(node);
		scope?.setRowActive(node, activeFlag);
		return () => {
			unregister?.();
			if (rowEl === node) rowEl = null;
		};
	};

	const setActive = (active: boolean) => {
		activeFlag = active;
		const row = untrack(() => rowEl);
		if (row && scope) scope.setRowActive(row, active);
	};

	const setButtonEl = (el: HTMLElement | null) => {
		const row = untrack(() => rowEl);
		if (row && scope) scope.setRowButton(row, el);
	};

	const isHoveredGet = useFluidHoverSelect(
		scope?.activeStore,
		(active) => rowEl !== null && active !== null && scope?.orderedRows[active] === rowEl,
	);
	const isHovered = $derived.by(isHoveredGet);
	const isActiveRow = $derived(rowEl !== null && (scope?.activeRows.includes(rowEl) ?? false));

	let actionCount = $state(0);
	let actionsShowOnHover = $state(false);
	let hasBadge = $state(false);
	let openActions = $state(0);

	return {
		get rowEl() {
			return rowEl;
		},
		attachRow,
		get isHovered() {
			return isHovered;
		},
		get isActiveRow() {
			return isActiveRow;
		},
		isSubRow,
		setActive,
		setButtonEl,
		get actionCount() {
			return actionCount;
		},
		get actionsShowOnHover() {
			return actionsShowOnHover;
		},
		get hasBadge() {
			return hasBadge;
		},
		setActions: (count, showOnHover) => {
			actionCount = count;
			actionsShowOnHover = showOnHover;
		},
		setHasBadge: (next) => {
			hasBadge = next;
		},
		get actionOpen() {
			return openActions > 0;
		},
		onActionToggle: (open) => {
			untrack(() => (openActions = Math.max(0, openActions + (open ? 1 : -1))));
		},
	};
}

// ─── Trailing-gutter math ────────────────────────────────────────────────────
//
// The label reserves exactly the trailing run it has to clear, plus one gap
// — the same rule the section header's label follows, so a row's chevron and
// a section header's chevron each sit one 4px gap from their action run.
// A run is: the badge's 24px slot (rightmost when present), the action
// cluster (24px apiece, 4px between), and a gap where both appear.
const ROW_BASE_PAD = 8;
const ROW_SLOT = 24;
const ROW_GAP = 4;
/** Where the run's rightmost element sits, measured from the row's right
 *  edge: a badge at right-2, an action cluster at right-1.5 (its wider box
 *  puts both on the same centre line). */
const ROW_BADGE_INSET = 8;
const ROW_ACTION_INSET = 6;

export function rowGutter(actionCount: number, hasBadge: boolean) {
	if (!actionCount && !hasBadge) return ROW_BASE_PAD;
	const actionsWidth = actionCount ? actionCount * ROW_SLOT + (actionCount - 1) * ROW_GAP : 0;
	const runWidth =
		(hasBadge ? ROW_SLOT : 0) + actionsWidth + (hasBadge && actionCount ? ROW_GAP : 0);
	const inset = hasBadge ? ROW_BADGE_INSET : ROW_ACTION_INSET;
	return inset + runWidth + ROW_GAP;
}

/** The two gutter variables a row's button carries, as a style string. */
export function gutterStyle(item: MenuItemContextValue | null, style?: string | null) {
	const gutterHover = rowGutter(item?.actionCount ?? 0, item?.hasBadge ?? false);
	const gutterRest = item?.actionsShowOnHover ? rowGutter(0, item?.hasBadge ?? false) : gutterHover;
	return `--row-gutter: ${gutterRest}px; --row-gutter-hover: ${gutterHover}px${style ? `; ${style}` : ''}`;
}

// The row publishes its button's height as --row-h so the absolutely placed
// badge and actions can center on it. Fixed `top-*` offsets drifted 2px on
// every height but the one they were tuned for. Read through `:has()` on the
// button's data-size, so it is right from the server render on, and mirrors
// SidebarMenuButton / SidebarMenuSubButton's height classes.
export function rowHeightClass(isSubRow: boolean, variant: string) {
	return isSubRow
		? cn(
				variant === 'compact' ? '[--row-h:24px]' : '[--row-h:28px]',
				'has-[>[data-size=sm]]:[--row-h:24px]',
			)
		: cn(
				variant === 'compact' ? '[--row-h:28px]' : '[--row-h:32px]',
				'has-[>[data-size=sm]]:[--row-h:28px] has-[>[data-size=lg]]:[--row-h:48px]',
			);
}

// Vertical offsets that center a trailing part on the row: the badge is h-5,
// actions are size-6.
export const BADGE_TOP = 'top-[calc((var(--row-h,32px)_-_20px)/2)]';
export const ACTION_TOP = 'top-[calc((var(--row-h,32px)_-_24px)/2)]';

// ─── SidebarMenuButton ───────────────────────────────────────────────────────

export const sidebarMenuButtonVariants = cva(
	// The trailing gutter is an exact reservation published by the row (see
	// rowGutter): --row-gutter at rest, --row-gutter-hover once hover-revealed
	// actions are showing. One rule per state instead of a class per
	// count/badge/reveal combination.
	// Disabled stays in the layout, and pointer events pass through it to the
	// row, since a browser sends no mouse events to a disabled button: the
	// container keeps seeing the moves, and fluid hover simply never lights it.
	'peer/menu-button relative z-10 flex w-full cursor-pointer select-none items-center gap-2 pl-2 text-left outline-none disabled:opacity-50 disabled:pointer-events-none transition-[padding] duration-80 pr-[var(--row-gutter)] group-hover/menu-item:pr-[var(--row-gutter-hover)] group-focus-within/menu-item:pr-[var(--row-gutter-hover)] group-hover/menu-sub-item:pr-[var(--row-gutter-hover)] group-focus-within/menu-sub-item:pr-[var(--row-gutter-hover)] data-[action-open]:pr-[var(--row-gutter-hover)]',
	{
		variants: {
			variant: {
				default: '',
				outline: 'border border-border bg-background',
			},
		},
		defaultVariants: { variant: 'default' },
	},
);

// ─── Props ───────────────────────────────────────────────────────────────────

export interface SidebarMenuProps extends HTMLAttributes<HTMLUListElement> {
	/** Pins the menu's rows to one step of the size ladder. Omitted, they
	 *  follow the surrounding SizeProvider. */
	size?: SizeVariant;
	/** Draw the traveling keyboard focus ring. Off, keyboard focus moves the
	 *  hover background only. @default true */
	focusRing?: boolean;
	ref?: HTMLUListElement | null;
	children?: Snippet;
}

export interface SidebarMenuItemProps extends HTMLLiAttributes {
	ref?: HTMLLIElement | null;
	children?: Snippet;
}

export type SidebarMenuSubItemProps = SidebarMenuItemProps;

/** Svelte: the row's label is `label`, or `children` given as a string; it gets the
 *  ghost-span weight treatment. A `children` snippet renders after it, as upstream's element
 *  children (dots, trailing icons); with no label it is the whole content. */
interface RowLabelProps {
	label?: string;
	children?: Snippet | string;
}

export interface SidebarMenuButtonProps
	extends
		Omit<HTMLButtonAttributes, 'children'>,
		VariantProps<typeof sidebarMenuButtonVariants>,
		RowLabelProps {
	isActive?: boolean;
	size?: 'default' | 'sm' | 'lg';
	icon?: IconComponent;
	/** Semantic thread state for status-dot navigation. Drives the dot
	 *  visuals (`active`/`unread` → filled, `idle` → ring), stamps
	 *  `data-status` on the button, appends visually-hidden "unread" text for
	 *  screen readers, and `"active"` implies `isActive`. */
	status?: 'active' | 'unread' | 'idle';
	/** Visual-only dot in the icon column — the escape hatch when the
	 *  semantic `status` vocabulary doesn't fit. Overrides the dot derived
	 *  from `status`. Ignored when `icon` is set. */
	dot?: 'filled' | 'ring';
	render?: SlotRender;
	/** Svelte: a link's attributes, for `render="a"`. */
	href?: string;
	ref?: HTMLElement | null;
}

export interface SidebarMenuActionProps extends Omit<HTMLButtonAttributes, 'children'> {
	showOnHover?: boolean;
	render?: SlotRender;
	ref?: HTMLElement | null;
	children?: Snippet;
}

export interface SidebarMenuActionsProps extends HTMLAttributes<HTMLDivElement> {
	/** Hide the cluster until the row is hovered or focused. */
	showOnHover?: boolean;
	ref?: HTMLDivElement | null;
	children?: Snippet;
}

export interface SidebarMenuBadgeProps extends HTMLAttributes<HTMLDivElement> {
	ref?: HTMLDivElement | null;
	children?: Snippet;
}

export interface SidebarMenuSkeletonProps extends HTMLAttributes<HTMLDivElement> {
	showIcon?: boolean;
	ref?: HTMLDivElement | null;
}

export interface SidebarMenuSubProps extends HTMLAttributes<HTMLUListElement> {
	/** Built-in measured-height collapse. Omitted, the sub-menu is always
	 *  visible; wire it to state (with a toggling SidebarMenuButton) for a
	 *  collapsible tree. */
	open?: boolean;
	ref?: HTMLUListElement | null;
	children?: Snippet;
}

export interface SidebarMenuSubButtonProps
	extends Omit<HTMLAnchorAttributes, 'children'>, RowLabelProps {
	isActive?: boolean;
	size?: 'sm' | 'md';
	icon?: IconComponent;
	render?: SlotRender;
	ref?: HTMLElement | null;
}
