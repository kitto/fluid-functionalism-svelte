// Ported from mickadesign/fluid-functionalism registry/default/hooks/use-fluid-hover.ts @ d26eb157
// Svelte: see the notes on useFluidHover, useFluidHoverSelect and useRegisterFluidHoverItem.
import { untrack } from 'svelte';

export interface ItemRect {
	top: number;
	height: number;
	left: number;
	width: number;
}

export interface UseFluidHoverOptions {
	/**
	 * With `nearest`, which direction to resolve the nearest item along.
	 *   "y"  — vertical lists (default): closest by top/height
	 *   "x"  — horizontal strips: closest by left/width
	 *   "xy" — 2-D grids: closest card across both rows AND columns,
	 *          measured by Euclidean distance to each item's center
	 */
	axis?: 'x' | 'y' | 'xy';
	/**
	 * Makes an item invisible to hit-testing without unregistering it — for
	 * rows that stay mounted while clipped away (a collapsed sub-tree).
	 * Unregistering would invalidate every measurement; a skipped item keeps
	 * the set stable. Consulted per mouse move, so keep it cheap.
	 */
	isItemDisabled?: (element: HTMLElement) => boolean;
	/**
	 * With `nearest`, whether a click that lands between items (a gap, the
	 * padding, past the last row) is routed to the highlighted item, so what
	 * is lit is what a click hits. On by default: in a menu or a list the
	 * highlight is a promise about the click. Without `nearest` nothing is lit
	 * between items but across the seam between two rows (a few px), and only
	 * a click there is routed. Pass `false` where empty
	 * space should stay
	 * inert (rows with destructive actions, generous whitespace), or
	 * `{ maxDistance }` to route only clicks within that many pixels of the
	 * highlighted item's edge.
	 */
	gapClick?: boolean | { maxDistance?: number };
	/**
	 * Whether empty space lights the nearest item. Off by default: only the
	 * item under the pointer lights, and the highlight fades out over empty
	 * space (a popup's padding, the unfilled end of a grid row, a label beside
	 * a control), gliding again from the next item it lands on. Pass `true` to
	 * light the item nearest the pointer wherever it is in the container.
	 */
	nearest?: boolean;
	/**
	 * Whether the highlight goes to the item under the pointer when the items
	 * scroll under a pointer at rest. Off by default: in a menu or a list box
	 * the highlight is also where focus is, and moving one without the other
	 * would light an item that Enter doesn't pick. For lists whose highlight
	 * is hover only (a table's rows).
	 */
	followScroll?: boolean;
}

/**
 * The highlighted index as a store a row can subscribe to. Read it with
 * `useFluidHoverSelect` instead of passing `activeIndex` down a context: a
 * context re-renders every row on every highlight change, a selector
 * re-renders the row the highlight left and the row it reached.
 */
export interface FluidHoverActiveStore {
	subscribe: (listener: () => void) => () => void;
	get: () => number | null;
}

export interface UseFluidHoverReturn {
	activeIndex: number | null;
	setActiveIndex: (value: number | null | ((current: number | null) => number | null)) => void;
	/** `activeIndex` as a stable store, for rows (see `useFluidHoverSelect`). */
	activeStore: FluidHoverActiveStore;
	itemRects: ItemRect[];
	/**
	 * True once every registered item has been measured and no remeasure is
	 * pending, i.e. `itemRects` describes the current item set. Gate absolutely
	 * positioned overlays on it: an overlay that mounts against a rect a later
	 * pass still corrects animates from the wrong place to the right one, which
	 * reads as the highlight sliding in from another row.
	 */
	isMeasured: boolean;
	/**
	 * Counts pointer entries. It steps when the pointer, having entered the
	 * container, first moves the highlight, so the highlight keyed on it fades
	 * in at the new row instead of sliding over from where it was last (a row
	 * lit from the keyboard, or one still fading out).
	 */
	session: number;
	/** The same count as `session`, for code that reads it outside a render. */
	sessionRef: { readonly current: number };
	handlers: {
		/** Picks the item nearest the pointer. Moves that happened in a
		 *  portalled child (a row's own dropdown) are ignored. */
		onmousemove: (e: MouseEvent) => void;
		onmouseenter: () => void;
		onmouseleave: () => void;
		/**
		 * Routes a click that lands between items (a gap, the padding, past the
		 * last row) to the highlighted item, so the highlight and the click agree:
		 * what is lit is what a click hits. A click inside an item is left to the
		 * item, and so is one on a control between items (a search field) or
		 * from a portalled child (a row's own dropdown): it never landed between
		 * these items. Disabled items (`isItemDisabled`) are never activated.
		 */
		onclick: (e: MouseEvent) => void;
	};
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	/**
	 * Invalidates the published rects and runs the hook's coalesced measurement
	 * pass again, holding `isMeasured` false until it settles. Reach for it when
	 * the rects may be wrong and showing an overlay against them would misplace
	 * it: a popup that stays mounted between opens keeps its items registered,
	 * so nothing else would notice that its rects were taken while it was
	 * hidden. Registration, item resize, and container resize already trigger
	 * a pass; do not call this on `children` changes.
	 */
	remeasure: () => void;
	/**
	 * Re-reads the rects synchronously, keeping `isMeasured` as it is. Only for
	 * layout that moves the rows under a visible overlay frame by frame (the
	 * accordion re-measures inside its height animation). Everything else
	 * wants `remeasure`, or nothing.
	 */
	measureItems: () => void;
}

export interface PickNearestInput {
	axis: 'x' | 'y' | 'xy';
	/** The pointer, in viewport coordinates. */
	point: { x: number; y: number };
	/** Item rects in the container's layout space (sparse: unregistered slots
	 *  are undefined). */
	rects: readonly (ItemRect | undefined)[];
	/** The container's bounding rect and live scroll / border offsets, which
	 *  map layout rects into the pointer's viewport space. */
	containerRect: { left: number; top: number; width: number; height: number };
	scroll: { x: number; y: number };
	border: { x: number; y: number };
	/** Layout size of the container, so a cumulative ancestor `transform:
	 *  scale` (a popup mid scale-in) can be factored out per axis. */
	layoutSize: { width: number; height: number };
	/** Skips an item without unregistering it. */
	isDisabled?: (index: number) => boolean;
}

/**
 * The rule, as one pure function: an item the pointer is inside wins;
 * otherwise the item whose center is nearest does, so a pointer in a gap, in
 * the padding, or past the last row still lands. `y` and `x` measure one
 * coordinate; `xy` measures the straight line to each center. Ties keep the
 * first item. The hook calls this once per animation frame; the docs page
 * times it.
 */
export function pickNearest({
	axis,
	point,
	rects,
	containerRect,
	scroll,
	border,
	layoutSize,
	isDisabled,
}: PickNearestInput): number | null {
	const scaleX = layoutSize.width > 0 ? containerRect.width / layoutSize.width : 1;
	const scaleY = layoutSize.height > 0 ? containerRect.height / layoutSize.height : 1;
	let closestIndex: number | null = null;
	let closestDistance = Infinity;
	let containingIndex: number | null = null;

	for (let index = 0; index < rects.length; index++) {
		const r = rects[index];
		if (!r) continue;
		if (isDisabled?.(index)) continue;

		if (axis === 'xy') {
			const left = containerRect.left + (border.x + r.left - scroll.x) * scaleX;
			const top = containerRect.top + (border.y + r.top - scroll.y) * scaleY;
			const width = r.width * scaleX;
			const height = r.height * scaleY;
			if (point.x >= left && point.x <= left + width && point.y >= top && point.y <= top + height) {
				containingIndex = index;
			}
			const distance = Math.hypot(point.x - (left + width / 2), point.y - (top + height / 2));
			if (distance < closestDistance) {
				closestDistance = distance;
				closestIndex = index;
			}
			continue;
		}

		const horizontal = axis === 'x';
		const mousePos = horizontal ? point.x : point.y;
		const scale = horizontal ? scaleX : scaleY;
		const itemStart =
			(horizontal ? containerRect.left : containerRect.top) +
			((horizontal ? border.x : border.y) +
				(horizontal ? r.left : r.top) -
				(horizontal ? scroll.x : scroll.y)) *
				scale;
		const itemSize = (horizontal ? r.width : r.height) * scale;
		if (mousePos >= itemStart && mousePos <= itemStart + itemSize) {
			containingIndex = index;
		}
		const distance = Math.abs(mousePos - (itemStart + itemSize / 2));
		if (distance < closestDistance) {
			closestDistance = distance;
			closestIndex = index;
		}
	}

	return containingIndex ?? closestIndex;
}

/**
 * Whether an event happened inside the element whose handler hears it.
 * React bubbles events from portalled children (a dropdown opened from a
 * row, a submenu, a tooltip) through their React ancestors, so a list's
 * handlers also hear moves, clicks and focus changes that happened in
 * another layer. The hook's own move and click handlers skip those; a
 * consumer with handlers of its own (focus, keys) can call this too. A bare
 * point with no target (a caller re-picking at a remembered position)
 * counts as the list's own.
 */
export function isOwnEvent(e: { currentTarget?: EventTarget | null; target?: EventTarget | null }) {
	const { currentTarget, target } = e;
	if (!(currentTarget instanceof Node) || !(target instanceof Node)) return true;
	return currentTarget.contains(target);
}

/**
 * Svelte: where a layer moved to `body` was rendered, set by a portal that stands in for React's
 * (PopupShield), so pointer events can treat it as inside that place, as React's tree does. A
 * registered symbol, so the shield sets it without importing this file.
 */
const PORTAL_ORIGIN = Symbol.for('fluid-functionalism.portal-origin');

/** The element's top-level layer: its ancestor right under `body`. */
function layerOf(node: Element): Element {
	let layer = node;
	while (layer.parentElement && layer.parentElement !== document.body) layer = layer.parentElement;
	return layer;
}

/** A PopupShield that is up and was rendered inside `el`. */
function ownShield(el: Element): Element | null {
	for (const shield of document.querySelectorAll('body > [data-slot="popup-shield"]')) {
		const origin = (shield as { [PORTAL_ORIGIN]?: Element })[PORTAL_ORIGIN];
		if (origin && el.contains(origin)) return shield;
	}
	return null;
}

/** Set on the highlighted item (boolean attribute). */
export const ACTIVE_ATTR = 'data-fluid-hover-active';
/** Set on the container: the highlighted index, or absent. */
export const ACTIVE_INDEX_ATTR = 'data-fluid-hover-active-index';

const ACTIVATOR_SELECTOR =
	"a[href], button, [role='menuitem'], [role='menuitemradio'], [role='menuitemcheckbox'], [role='option'], [role='radio'], [role='checkbox'], [role='tab'], [role='link'], [role='button']";

/**
 * The element a routed click should land on. A registered item is usually
 * the interactive row itself; when it is only a box around one (a sidebar
 * row around its button, a card around its link), the first control inside
 * is what a real click on the row would have reached.
 */
function resolveActivator(element: HTMLElement): HTMLElement {
	if (element.matches(ACTIVATOR_SELECTOR) || element.hasAttribute('tabindex')) {
		return element;
	}
	return element.querySelector<HTMLElement>(ACTIVATOR_SELECTOR) ?? element;
}

/**
 * How many frames the coalesced remeasure retries while the registered items
 * still have no layout box. A popup can be in the DOM one frame before it is
 * laid out; retrying beats publishing zeroed rects, and the cap keeps a list
 * that stays hidden for good from spinning frames forever.
 */
const measurementAttempts = 3;

// Rows in a list sit a hairline apart (2px). A pointer crossing that seam
// is still between two items, not in empty space: the item it just left
// stays lit, so the highlight glides on instead of fading out and back, and
// a click there goes to it.
const SEAM = 4;

function distanceToRect(r: DOMRect, point: { x: number; y: number }) {
	const dx = Math.max(r.left - point.x, 0, point.x - r.right);
	const dy = Math.max(r.top - point.y, 0, point.y - r.bottom);
	return Math.hypot(dx, dy);
}

/**
 * Svelte: `container` is a getter for the list element (React: a ref), `options` a getter so a
 * changed option is read on the next event. The return value is a live object: read its fields
 * where they are used, not destructured once. `handlers` are DOM event attributes
 * (`onmousemove`), so `{...hover.handlers}` spreads onto the container.
 */
export function useFluidHover<T extends HTMLElement>(
	container: () => T | null | undefined,
	options: () => UseFluidHoverOptions = () => ({}),
): UseFluidHoverReturn {
	const opts = $derived.by(options);
	const axis = $derived(opts.axis ?? 'y');
	const isItemDisabled = $derived(opts.isItemDisabled);
	const gapClick = $derived(opts.gapClick ?? true);
	const nearest = $derived(opts.nearest ?? false);
	const followScroll = $derived(opts.followScroll ?? false);
	const gapClickMaxDistance = $derived(
		typeof gapClick === 'object' ? (gapClick.maxDistance ?? Infinity) : Infinity,
	);
	const items = new Map<number, HTMLElement>();
	let activeIndex = $state<number | null>(null);
	// Svelte: state is read synchronously, so the ref mirror upstream keeps for handlers is the
	// state itself, read without tracking.
	const activeIndexNow = () => untrack(() => activeIndex);
	const listeners = new Set<() => void>();
	const activeStore: FluidHoverActiveStore = {
		subscribe: (listener) => {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		get: () => activeIndex,
	};
	$effect.pre(() => {
		void activeIndex;
		untrack(() => listeners.forEach((listener) => listener()));
	});

	// The state, in the DOM: `data-fluid-hover-active` on the highlighted item
	// and `data-fluid-hover-active-index` on the container. Devtools shows it
	// and a test asserts on it without waiting for a frame. Svelte does not
	// manage these attributes, so it never clobbers them.
	$effect(() => {
		const el = container();
		const index = activeIndex;
		if (index === null) el?.removeAttribute(ACTIVE_INDEX_ATTR);
		else el?.setAttribute(ACTIVE_INDEX_ATTR, String(index));
		const active = index === null ? undefined : items.get(index);
		active?.setAttribute(ACTIVE_ATTR, '');
		return () => {
			active?.removeAttribute(ACTIVE_ATTR);
			// A row that re-registered under this index while it was highlighted
			// (a remount under a new key) was marked by registerItem, not by this
			// effect: drop the mark from whatever element holds the index now.
			if (index !== null) items.get(index)?.removeAttribute(ACTIVE_ATTR);
		};
	});
	let itemRects = $state.raw<ItemRect[]>([]);
	let isMeasured = $state(false);
	let session = $state(0);
	const sessionRef = { current: 0 };
	// Set when the pointer enters; the pointer's first change of highlight
	// starts the new session, in the same update as the change itself.
	let sessionPending = false;
	let rafId: number | null = null;
	let remeasureRafId: number | null = null;

	/**
	 * Publishes a rect for every registered item. Returns false when the
	 * measurement could not be completed (no container, or an item without a
	 * layout box) — nothing is published in that case, so the last complete
	 * measurement stands instead of being overwritten with zeroes.
	 */
	function runMeasurement() {
		const el = untrack(container);
		if (!el) return false;
		const rects: ItemRect[] = [];
		let everyItemHasLayout = true;
		items.forEach((element, index) => {
			// An element inside a display:none / not-yet-laid-out popup has no
			// offsetParent and reports every offset as 0. Publishing that would pin
			// overlays to the top of the list, so treat the whole pass as
			// incomplete. A boxless element is the only case: `position: fixed`
			// items also have no offsetParent but do have a size.
			const hasLayoutBox =
				element.offsetParent !== null || element.offsetWidth > 0 || element.offsetHeight > 0;
			if (!hasLayoutBox) {
				everyItemHasLayout = false;
				return;
			}
			// Use offset* instead of getBoundingClientRect so measurements are
			// unaffected by CSS transforms (e.g. scaleY animation on the parent
			// motion.div). offsetTop/offsetLeft are layout values relative to the
			// offsetParent (the scroll container), matching the coordinate space
			// used by `position: absolute` children. Items nested inside positioned
			// descendants of the container (a sidebar sub-menu's rows live inside a
			// positioned row) accumulate those ancestors' offsets, so every rect
			// lands in the container's own coordinate space; for a flat list the
			// loop never runs and this is exactly the plain offsetTop/offsetLeft.
			let top = element.offsetTop;
			let left = element.offsetLeft;
			let ancestor = element.offsetParent as HTMLElement | null;
			while (ancestor && ancestor !== el && el.contains(ancestor)) {
				top += ancestor.offsetTop + ancestor.clientTop;
				left += ancestor.offsetLeft + ancestor.clientLeft;
				ancestor = ancestor.offsetParent as HTMLElement | null;
			}
			rects[index] = {
				top,
				height: element.offsetHeight,
				left,
				width: element.offsetWidth,
			};
		});
		if (!everyItemHasLayout) return false;
		// Skip the state update when nothing moved (a cheap top/left/width/height
		// compare) so redundant remeasures don't churn re-renders.
		const prev = untrack(() => itemRects);
		let changed = prev.length !== rects.length;
		for (let i = 0; !changed && i < rects.length; i++) {
			const p = prev[i];
			const r = rects[i];
			if (p === r) continue; // both undefined (sparse slot)
			changed =
				!p ||
				!r ||
				p.top !== r.top ||
				p.left !== r.left ||
				p.width !== r.width ||
				p.height !== r.height;
		}
		if (changed) itemRects = rects;
		return true;
	}

	function measureItems() {
		runMeasurement();
	}

	/**
	 * The hook's single measurement pass: coalesces every trigger (item
	 * registration, container resize) into one remeasure on the next frame and
	 * is the only place readiness is reported, so `isMeasured` can never turn
	 * true while another pass is still queued.
	 */
	function scheduleMeasurement(attempts: number) {
		const attempt = (attemptsLeft: number) => {
			if (remeasureRafId !== null) {
				cancelAnimationFrame(remeasureRafId);
			}
			remeasureRafId = requestAnimationFrame(() => {
				remeasureRafId = null;
				if (runMeasurement()) {
					isMeasured = true;
				} else if (attemptsLeft > 1) {
					attempt(attemptsLeft - 1);
				}
			});
		};
		attempt(attempts);
	}

	function remeasure() {
		// Readiness drops first: until the pass below settles, the published rects
		// may not describe what is on screen, and an overlay positioned from them
		// would be corrected after mounting — which animates as a slide.
		isMeasured = false;
		scheduleMeasurement(measurementAttempts);
	}

	// Observes the registered items themselves (not just the container): rows
	// that change size in place — e.g. the site-wide size step flipping while a
	// selection background is up — must invalidate the published rects even when
	// the container the effect below captured has since been remounted and the
	// ref points at a different element than the one being observed.
	let itemRo: ResizeObserver | null = null;
	function getItemRo() {
		if (itemRo === null && typeof ResizeObserver !== 'undefined') {
			itemRo = new ResizeObserver(() => scheduleMeasurement(measurementAttempts));
		}
		return itemRo;
	}

	// Svelte: `owner` is the element leaving, on unregistration. Svelte runs one effect's cleanup
	// and re-run together, so a row that moves index can unregister its old slot after the row now
	// there has registered it (React runs every cleanup in a commit first). With `owner`, a slot
	// someone else holds is left alone.
	function registerItem(index: number, element: HTMLElement | null, owner?: HTMLElement) {
		if (element) {
			items.set(index, element);
			getItemRo()?.observe(element);
			if (index === activeIndexNow()) element.setAttribute(ACTIVE_ATTR, '');
		} else {
			const previous = items.get(index);
			if (owner && previous !== owner) {
				// Moved or replaced: the slot is someone else's now. The owner keeps its
				// observer and mark only if it holds another slot, the lit one for the mark.
				const now = indexOf(owner);
				if (now === undefined) itemRo?.unobserve(owner);
				if (now === undefined || now !== activeIndexNow()) owner.removeAttribute(ACTIVE_ATTR);
				return;
			}
			if (previous) itemRo?.unobserve(previous);
			// The mark leaves with the element: a row that only moved to another
			// index (a filtering list re-ordering) must not carry it there.
			previous?.removeAttribute(ACTIVE_ATTR);
			items.delete(index);
			// The highlighted row is gone: nothing should stay lit or receive a
			// routed click until the pointer picks again. Decided once this
			// update's registrations have run, so a row that only moved index
			// hands the highlight to the row now under it.
			if (index === activeIndexNow()) {
				queueMicrotask(() => {
					if (activeIndex === index && !items.has(index)) activeIndex = null;
				});
			}
		}
		// Coalesce rapid register/unregister calls (e.g. when a keyed block
		// remounts a list of rows) into a single remeasure on the next frame,
		// so consumers don't have to manually call measureItems after the
		// container's children swap.
		remeasure();
	}

	function indexOf(element: HTMLElement) {
		for (const [index, el] of items) if (el === element) return index;
		return undefined;
	}

	// The lit item, when the point sits in the seam between it and another
	// item: within SEAM of both, inside neither.
	function seamHold(point: { x: number; y: number }): number | null {
		const active = activeIndexNow();
		if (active === null) return null;
		const activeEl = items.get(active);
		if (!activeEl || isItemDisabled?.(activeEl)) return null;
		const activeRect = activeEl.getBoundingClientRect();
		const d = distanceToRect(activeRect, point);
		if (d === 0 || d > SEAM) return null;
		for (const [index, el] of items) {
			if (index === active || el.contains(activeEl) || activeEl.contains(el)) continue;
			if (isItemDisabled?.(el)) continue;
			const r = el.getBoundingClientRect();
			if (distanceToRect(r, point) > 0 && distanceToRect(r, point) <= SEAM) return active;
		}
		return null;
	}

	// The item at a point: the one under it, or with `nearest` the closest.
	function itemAt(el: HTMLElement, point: { x: number; y: number }, target: Node): number | null {
		const disabled = isItemDisabled;
		if (nearest)
			return pickNearest({
				axis,
				point,
				rects: untrack(() => itemRects),
				containerRect: el.getBoundingClientRect(),
				scroll: { x: el.scrollLeft, y: el.scrollTop },
				border: { x: el.clientLeft, y: el.clientTop },
				layoutSize: { width: el.offsetWidth, height: el.offsetHeight },
				isDisabled: disabled
					? (index) => {
							const item = items.get(index);
							return !!item && disabled(item);
						}
					: undefined,
			});
		// The item under the pointer, or none. Items can nest (a sidebar
		// row's sub-rows sit inside it): the innermost one holding the
		// pointer wins.
		let next: number | null = null;
		let hit: HTMLElement | null = null;
		for (const [index, item] of items) {
			if (!item.contains(target) || disabled?.(item)) continue;
			if (!hit || hit.contains(item)) {
				hit = item;
				next = index;
			}
		}
		// In the seam between the lit item and its neighbour (or in a parent
		// row around sub-rows a seam apart), the lit item holds.
		const held = seamHold(point);
		if (held !== null && held !== next) {
			const heldEl = items.get(held);
			if (!hit || (heldEl && hit.contains(heldEl))) return held;
		}
		return next;
	}

	// Where the pointer last moved inside the container, while the highlight
	// is the pointer's: gone once it leaves, or once the highlight is set
	// from outside (the keyboard, focus), until the pointer moves again.
	let point: { x: number; y: number } | null = null;

	function handleMouseMove(e: MouseEvent) {
		if (!isOwnEvent(e)) return;
		const mouseX = e.clientX;
		const mouseY = e.clientY;
		const target = e.target as Node;
		point = { x: mouseX, y: mouseY };

		if (rafId !== null) {
			cancelAnimationFrame(rafId);
		}

		rafId = requestAnimationFrame(() => {
			rafId = null;
			const el = untrack(container);
			if (!el) return;
			const next = itemAt(el, { x: mouseX, y: mouseY }, target);
			if (sessionPending && next !== activeIndexNow()) {
				sessionPending = false;
				sessionRef.current += 1;
				session = sessionRef.current;
			} else if (next !== null && next === activeIndexNow()) {
				// Entered onto the item already lit (by the keyboard, or a list
				// that lights its first row on open): the pointer takes that
				// highlight over, and leaving the item glides it on. Left
				// pending, the first move off faded it out there and back in.
				sessionPending = false;
			}
			// Empty space put the highlight out: the next item lit fades it in
			// there, as on entering, instead of sliding from the last one.
			if (next === null) sessionPending = true;
			activeIndex = next;
		});
	}

	// Hover is what sits under the pointer, moved or not: when the items
	// scroll under a pointer at rest, the highlight goes to the item now
	// under it, as the browser's own :hover does, instead of riding away on
	// the item it was on (which left a row lit under no pointer, and
	// whatever follows :hover, like a row's checkbox, on another row). It
	// glides there as usual: the items move one way and the highlight the
	// other, so on screen it stays where the pointer is.
	$effect(() => {
		if (!followScroll) return;
		let frame: number | null = null;
		const follow = () => {
			frame = null;
			const el = untrack(container);
			const at = point;
			if (!el || !at) return;
			const target = document.elementFromPoint(at.x, at.y);
			// Something else is over the container there (a popup opened from an
			// item): the pointer is its business, and the highlight stays put.
			if (!target || !el.contains(target)) return;
			const next = itemAt(el, at, target);
			if (next === activeIndexNow()) return;
			// As a pointer move does: after empty space, the next item lit fades
			// the highlight in there instead of sliding from the last one.
			if (sessionPending && next !== null) {
				sessionPending = false;
				sessionRef.current += 1;
				session = sessionRef.current;
			}
			if (next === null) sessionPending = true;
			activeIndex = next;
		};
		const onScroll = () => {
			// A touch screen has no pointer at rest: the last tap's point would
			// drag the highlight across whatever scrolls under it.
			if (!point || frame !== null || window.matchMedia('(hover: none)').matches) return;
			frame = requestAnimationFrame(follow);
		};
		window.addEventListener('scroll', onScroll, { capture: true, passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll, { capture: true });
			if (frame !== null) cancelAnimationFrame(frame);
		};
	});

	// Svelte: in React a popup portalled out of an item (a crumb's menu, and
	// the PopupShield laid over the page under it) is still a child of the
	// container, so the pointer moving onto it is no leave and coming back is
	// no enter: the item that opened it stays lit. The DOM fires both. A shield
	// records where it was rendered (PORTAL_ORIGIN): while one rendered inside
	// the container is up, a leave onto another top-level layer (the shield,
	// or the popup above it) is held, and the pointer leaves for real once it
	// reaches anything else. Coming back is no enter.
	let leftTo: EventTarget | null = null;
	let held: (() => void) | null = null;
	let skipEnter = false;
	$effect(() => {
		const el = container();
		if (!el) return;
		const onOut = (e: MouseEvent) => (leftTo = e.relatedTarget);
		el.addEventListener('mouseout', onOut);
		return () => {
			el.removeEventListener('mouseout', onOut);
			held?.();
		};
	});

	function hold(el: HTMLElement, shield: Element) {
		const onOver = (e: MouseEvent) => {
			const target = e.target;
			if (target instanceof Node && el.contains(target)) {
				release();
				skipEnter = true;
				return;
			}
			if (shield.isConnected && target instanceof Element && !layerOf(target).contains(el)) return;
			release();
			leave();
		};
		const release = () => {
			document.removeEventListener('mouseover', onOver, true);
			held = null;
		};
		document.addEventListener('mouseover', onOver, true);
		held = release;
	}

	function handleMouseEnter() {
		if (skipEnter) {
			skipEnter = false;
			return;
		}
		sessionPending = true;
	}

	function handleMouseLeave() {
		const el = untrack(container);
		skipEnter = false;
		// Onto another layer (not the app's) while a shield rendered inside is
		// up: the shield, or the popup above it.
		const shield = el && !held ? ownShield(el) : null;
		if (el && shield && leftTo instanceof Element && !layerOf(leftTo).contains(el)) {
			hold(el, shield);
			return;
		}
		leave();
	}

	function leave() {
		if (rafId !== null) {
			cancelAnimationFrame(rafId);
			rafId = null;
		}
		point = null;
		activeIndex = null;
	}

	// Set from outside (the keyboard, focus), the highlight is no longer the
	// pointer's: a scroll that follows (the focused row brought into view)
	// must not hand it back to the item under a pointer at rest.
	function setActiveIndexFromOutside(
		value: number | null | ((current: number | null) => number | null),
	) {
		point = null;
		activeIndex = typeof value === 'function' ? value(activeIndexNow()) : value;
	}

	function handleClick(e: MouseEvent) {
		const target = e.target as Node | null;
		if (!target) return;
		// Inside an item: the item owns the click.
		for (const element of items.values()) {
			if (element.contains(target)) return;
		}
		// A row that unmounted while its own click was still bubbling (a pick
		// whose primitive re-renders the list synchronously, like a "create"
		// row that becomes a real item) already landed; it is not a gap.
		if (!target.isConnected) return;
		// Nor is a click from something rendered through a portal (a dropdown
		// opened from a row, a submenu): it never happened between these rows.
		if (!isOwnEvent(e)) return;
		// A control that sits between the rows (a search field at the top of
		// a menu, a footer button) keeps its own click too.
		const control = (target as Element).closest?.(
			"input, textarea, select, button, a, summary, [contenteditable], [role='textbox'], [role='searchbox'], [role='button']",
		);
		if (control) return;
		if (gapClick === false) return;
		// Without nearest nothing is lit between items, except across the
		// seam between two rows, where the row just left holds. The highlight
		// updates a frame late, so one still lit from further away must not
		// take a click that landed in a wider gap.
		const index = nearest ? activeIndexNow() : seamHold({ x: e.clientX, y: e.clientY });
		if (index === null) return;
		const element = items.get(index);
		if (!element || isItemDisabled?.(element)) return;
		if (gapClickMaxDistance !== Infinity) {
			const r = element.getBoundingClientRect();
			const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
			const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
			if (Math.hypot(dx, dy) > gapClickMaxDistance) return;
		}
		// A real DOM click on the item, so its own handlers (and the primitive
		// wrapping it, if any) run exactly as if the pointer had been inside.
		resolveActivator(element).click();
	}

	// Remeasure when the container resizes — a reflow moves items even though
	// the registered set is unchanged, which would otherwise leave itemRects
	// stale. Coalesced through the same rAF as register/unregister. Readiness is
	// deliberately not dropped: the item set is unchanged, so the published rects
	// stay usable, and hiding overlays on every reflow would flicker them.
	$effect(() => {
		const el = container();
		if (!el || typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(() => scheduleMeasurement(measurementAttempts));
		ro.observe(el);
		return () => ro.disconnect();
	});

	// Clean up rAF and the item observer on unmount
	$effect(() => {
		return () => {
			if (rafId !== null) {
				cancelAnimationFrame(rafId);
			}
			if (remeasureRafId !== null) {
				cancelAnimationFrame(remeasureRafId);
			}
			itemRo?.disconnect();
			itemRo = null;
		};
	});

	return {
		get activeIndex() {
			return activeIndex;
		},
		setActiveIndex: setActiveIndexFromOutside,
		activeStore,
		get itemRects() {
			return itemRects;
		},
		get isMeasured() {
			return isMeasured;
		},
		get session() {
			return session;
		},
		sessionRef,
		handlers: {
			onmousemove: handleMouseMove,
			onmouseenter: handleMouseEnter,
			onmouseleave: handleMouseLeave,
			onclick: handleClick,
		},
		registerItem,
		remeasure,
		measureItems,
	};
}

/**
 * Reads one value derived from the highlighted index. The selector must
 * return a primitive:
 *
 *   const isActive = $derived.by(useFluidHoverSelect(ctx?.activeStore, (i) => i === index));
 *
 * A missing store (a row rendered outside a list) reads as nothing lit.
 * Svelte: returns a getter. Reading it tracks the highlighted index, and a
 * `$derived` over it only updates its readers when the selected value changes.
 */
export function useFluidHoverSelect<T>(
	store: FluidHoverActiveStore | null | undefined,
	select: (activeIndex: number | null) => T,
): () => T {
	return () => select(store ? store.get() : null);
}

/**
 * Registers an item's element with its list for as long as it is mounted.
 * The one way rows join a list: pass the hook's `registerItem` (or the copy
 * a context hands down), the row's index, and its element. Either may be
 * missing for a row rendered outside a list (a standalone card, an accordion
 * item that is not grouped); then nothing is registered.
 * Svelte: each argument is a getter (React: values and a ref).
 */
export function useRegisterFluidHoverItem(
	registerItem: () =>
		| ((index: number, element: HTMLElement | null, owner?: HTMLElement) => void)
		| undefined,
	index: () => number | undefined,
	element: () => HTMLElement | null | undefined,
) {
	$effect(() => {
		const register = registerItem();
		const i = index();
		const el = element();
		if (!register || i === undefined || !el) return;
		untrack(() => register(i, el));
		return () => untrack(() => register(i, null, el));
	});
}
