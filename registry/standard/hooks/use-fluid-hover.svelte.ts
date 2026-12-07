// Ported from mickadesign/fluid-functionalism registry/standard/hooks/use-fluid-hover.ts @ 033f95e7
// Svelte: the same signatures as registry/default/hooks/use-fluid-hover.svelte.ts (getters in, a
// live object out), so a component imports either from the same installed path.
import { untrack } from 'svelte';

// ---------------------------------------------------------------------------
// Standard hover: the same API as fluid hover, without the glide. The item
// under the pointer lights and nothing else does: no nearest item across
// empty space, no clicks routed from a gap, no highlight travelling between
// rows. Items are still measured, because the components draw their focus
// rings and selected fills from these rects.
// ---------------------------------------------------------------------------

export interface ItemRect {
	top: number;
	height: number;
	left: number;
	width: number;
}

export interface UseFluidHoverOptions {
	/** Kept for API parity with fluid hover. Standard hover lights the item
	 *  under the pointer, so the axis has nothing to resolve. */
	axis?: 'x' | 'y' | 'xy';
	/**
	 * Makes an item invisible to hit-testing without unregistering it, for
	 * rows that stay mounted while clipped away (a collapsed sub-tree).
	 */
	isItemDisabled?: (element: HTMLElement) => boolean;
	/** Kept for API parity. Nothing is lit between items, so no click is
	 *  routed from a gap. */
	gapClick?: boolean | { maxDistance?: number };
	/** Kept for API parity. Empty space never lights an item. */
	nearest?: boolean;
	/**
	 * Whether the highlight goes to the item under the pointer when the items
	 * scroll under a pointer at rest. Off by default; for lists whose
	 * highlight is hover only (a table's rows).
	 */
	followScroll?: boolean;
}

/** The highlighted index as a store rows subscribe to through
 *  `useFluidHoverSelect`, so a change re-renders only the rows it touches. */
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
	/** True once every registered item has been measured and no remeasure is
	 *  pending. Gate absolutely positioned overlays on it. */
	isMeasured: boolean;
	/** Counts pointer entries into the container. */
	session: number;
	/** The same count as `session`, for code that reads it outside a render. */
	sessionRef: { readonly current: number };
	handlers: {
		/** Lights the item under the pointer, or none. Moves that happened in a
		 *  portalled child (a row's own dropdown) are ignored. */
		onmousemove: (e: MouseEvent) => void;
		onmouseenter: () => void;
		onmouseleave: () => void;
		/** Kept for API parity: a click between items stays where it landed. */
		onclick: (e: MouseEvent) => void;
	};
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	/** Invalidates the published rects and measures again on the next frame,
	 *  holding `isMeasured` false until it settles. */
	remeasure: () => void;
	/** Re-reads the rects synchronously, keeping `isMeasured` as it is. */
	measureItems: () => void;
}

/**
 * Whether an event happened inside the element whose handler hears it.
 * React bubbles events from portalled children through their React
 * ancestors; a bare point with no target counts as the list's own.
 */
export function isOwnEvent(e: { currentTarget?: EventTarget | null; target?: EventTarget | null }) {
	const { currentTarget, target } = e;
	if (!(currentTarget instanceof Node) || !(target instanceof Node)) return true;
	return currentTarget.contains(target);
}

/** Set on the highlighted item (boolean attribute). */
export const ACTIVE_ATTR = 'data-fluid-hover-active';
/** Svelte: where a layer moved to `body` was rendered (PopupShield sets it). */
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

/** Set on the container: the highlighted index, or absent. */
export const ACTIVE_INDEX_ATTR = 'data-fluid-hover-active-index';

/** Frames a remeasure retries while the items still have no layout box (a
 *  popup in the DOM a frame before it is laid out). */
const measurementAttempts = 3;

const noop = () => {};

/**
 * Svelte: `container` is a getter for the list element (React: a ref), `options` a getter. The
 * return value is a live object; `handlers` are DOM event attributes.
 */
export function useFluidHover<T extends HTMLElement>(
	container: () => T | null | undefined,
	options: () => UseFluidHoverOptions = () => ({}),
): UseFluidHoverReturn {
	const opts = $derived.by(options);
	const isItemDisabled = $derived(opts.isItemDisabled);
	const followScroll = $derived(opts.followScroll ?? false);
	const items = new Map<number, HTMLElement>();
	let activeIndex = $state<number | null>(null);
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

	// The state, in the DOM: the highlighted item carries the attribute, the
	// container the index. Components style lit rows from it.
	$effect(() => {
		const el = container();
		const index = activeIndex;
		if (index === null) el?.removeAttribute(ACTIVE_INDEX_ATTR);
		else el?.setAttribute(ACTIVE_INDEX_ATTR, String(index));
		const active = index === null ? undefined : items.get(index);
		active?.setAttribute(ACTIVE_ATTR, '');
		return () => {
			active?.removeAttribute(ACTIVE_ATTR);
			if (index !== null) items.get(index)?.removeAttribute(ACTIVE_ATTR);
		};
	});

	let itemRects = $state.raw<ItemRect[]>([]);
	let isMeasured = $state(false);
	let session = $state(0);
	const sessionRef = { current: 0 };
	let remeasureRafId: number | null = null;

	/** Publishes a rect for every registered item, in the container's layout
	 *  space (offsets, so a scaling popup doesn't skew them). Returns false,
	 *  publishing nothing, while an item has no layout box. */
	function runMeasurement() {
		const el = untrack(container);
		if (!el) return false;
		const rects: ItemRect[] = [];
		let everyItemHasLayout = true;
		items.forEach((element, index) => {
			if (
				element.offsetParent === null &&
				element.offsetWidth === 0 &&
				element.offsetHeight === 0
			) {
				everyItemHasLayout = false;
				return;
			}
			let top = element.offsetTop;
			let left = element.offsetLeft;
			let ancestor = element.offsetParent as HTMLElement | null;
			while (ancestor && ancestor !== el && el.contains(ancestor)) {
				top += ancestor.offsetTop + ancestor.clientTop;
				left += ancestor.offsetLeft + ancestor.clientLeft;
				ancestor = ancestor.offsetParent as HTMLElement | null;
			}
			rects[index] = { top, height: element.offsetHeight, left, width: element.offsetWidth };
		});
		if (!everyItemHasLayout) return false;
		const prev = untrack(() => itemRects);
		let changed = prev.length !== rects.length;
		for (let i = 0; !changed && i < rects.length; i++) {
			const p = prev[i];
			const r = rects[i];
			if (p === r) continue;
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

	// Every trigger (registration, resize) coalesces into one pass on the
	// next frame, the only place readiness is reported.
	function scheduleMeasurement(attempts: number) {
		const attempt = (attemptsLeft: number) => {
			if (remeasureRafId !== null) cancelAnimationFrame(remeasureRafId);
			remeasureRafId = requestAnimationFrame(() => {
				remeasureRafId = null;
				if (runMeasurement()) isMeasured = true;
				else if (attemptsLeft > 1) attempt(attemptsLeft - 1);
			});
		};
		attempt(attempts);
	}

	function remeasure() {
		isMeasured = false;
		scheduleMeasurement(measurementAttempts);
	}

	// Rows that change size in place invalidate the rects too.
	let itemRo: ResizeObserver | null = null;
	function getItemRo() {
		if (itemRo === null && typeof ResizeObserver !== 'undefined') {
			itemRo = new ResizeObserver(() => scheduleMeasurement(measurementAttempts));
		}
		return itemRo;
	}

	// Svelte: `owner` is the element leaving, on unregistration, as in fluid hover's hook (see
	// PORTING.md, "Effect order").
	function registerItem(index: number, element: HTMLElement | null, owner?: HTMLElement) {
		if (element) {
			items.set(index, element);
			getItemRo()?.observe(element);
			if (index === activeIndexNow()) element.setAttribute(ACTIVE_ATTR, '');
		} else {
			const previous = items.get(index);
			if (owner && previous !== owner) {
				const now = indexOf(owner);
				if (now === undefined) itemRo?.unobserve(owner);
				if (now === undefined || now !== activeIndexNow()) owner.removeAttribute(ACTIVE_ATTR);
				return;
			}
			if (previous) itemRo?.unobserve(previous);
			previous?.removeAttribute(ACTIVE_ATTR);
			items.delete(index);
			// The lit row is gone: nothing stays lit until the pointer moves.
			if (index === activeIndexNow()) {
				queueMicrotask(() => {
					if (activeIndex === index && !items.has(index)) activeIndex = null;
				});
			}
		}
		remeasure();
	}

	function indexOf(element: HTMLElement) {
		for (const [index, el] of items) if (el === element) return index;
		return undefined;
	}

	// The item holding a node, or none. Items can nest (a sidebar row's
	// sub-rows sit inside it): the innermost one wins.
	function itemAt(target: Node): number | null {
		let next: number | null = null;
		let hit: HTMLElement | null = null;
		for (const [index, el] of items) {
			if (!el.contains(target) || isItemDisabled?.(el)) continue;
			if (!hit || hit.contains(el)) {
				hit = el;
				next = index;
			}
		}
		return next;
	}

	// Where the pointer last moved inside the container, while the highlight
	// is the pointer's (see followScroll).
	let point: { x: number; y: number } | null = null;

	function handleMouseMove(e: MouseEvent) {
		if (!isOwnEvent(e)) return;
		point = { x: e.clientX, y: e.clientY };
		activeIndex = itemAt(e.target as Node);
	}

	// Items scrolling under a pointer at rest: the highlight goes to the one
	// now under it, as the browser's own :hover does.
	$effect(() => {
		if (!followScroll) return;
		let frame: number | null = null;
		const follow = () => {
			frame = null;
			const el = untrack(container);
			const at = point;
			if (!el || !at) return;
			const target = document.elementFromPoint(at.x, at.y);
			// Something else is over the container there: the highlight stays put.
			if (!target || !el.contains(target)) return;
			const next = itemAt(target);
			if (next !== activeIndexNow()) activeIndex = next;
		};
		const onScroll = () => {
			// A touch screen has no pointer at rest.
			if (!point || frame !== null || window.matchMedia('(hover: none)').matches) return;
			frame = requestAnimationFrame(follow);
		};
		window.addEventListener('scroll', onScroll, { capture: true, passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll, { capture: true });
			if (frame !== null) cancelAnimationFrame(frame);
		};
	});

	// Svelte: a popup portalled out of the container is still inside it for
	// React's pointer events. While a PopupShield rendered inside the
	// container is up, a leave onto another top-level layer is held, as in
	// registry/default's hook.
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
		sessionRef.current += 1;
		session = sessionRef.current;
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
		point = null;
		activeIndex = null;
	}

	// Set from outside (the keyboard, focus), the highlight is no longer the
	// pointer's: a scroll that follows must not hand it back.
	function setActiveIndexFromOutside(
		value: number | null | ((current: number | null) => number | null),
	) {
		point = null;
		activeIndex = typeof value === 'function' ? value(activeIndexNow()) : value;
	}

	// Remeasure when the container resizes: a reflow moves items even though
	// the registered set is unchanged.
	$effect(() => {
		const el = container();
		if (!el || typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(() => scheduleMeasurement(measurementAttempts));
		ro.observe(el);
		return () => ro.disconnect();
	});

	$effect(() => {
		return () => {
			if (remeasureRafId !== null) cancelAnimationFrame(remeasureRafId);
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
			onclick: noop,
		},
		registerItem,
		remeasure,
		measureItems,
	};
}

/**
 * Reads one value derived from the highlighted index, re-rendering only when
 * that value changes. The selector must return a primitive.
 * Svelte: returns a getter, as fluid hover's.
 */
export function useFluidHoverSelect<T>(
	store: FluidHoverActiveStore | null | undefined,
	select: (activeIndex: number | null) => T,
): () => T {
	return () => select(store ? store.get() : null);
}

/**
 * Registers an item's element with its list for as long as it is mounted.
 * Either argument may be missing for a row rendered outside a list; then
 * nothing is registered.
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
