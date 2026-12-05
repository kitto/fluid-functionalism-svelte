// Ported from mickadesign/fluid-functionalism registry/default/dropdown-sub.tsx @ 033f95e7
// Svelte: SubmenuChevron is submenu-chevron.svelte; this file keeps the hooks and constants.
import { untrack } from 'svelte';
import type { UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';
import type { MenuItemProps } from '#lib/components/ui/menu-item/index.js';

// ---------------------------------------------------------------------------
// Submenus inside a dropdown popup: the primitive-free half.
//
// The primitive (Base UI's SubmenuRoot, Radix's Sub) owns the safe area: the
// pointer can cut diagonally across other rows on its way to an open
// submenu without closing it. The fluid hover would still follow the
// pointer across those rows, so the highlight would point at "Share" while
// the "Move to" submenu stays open. useSubmenuHost stops that: while a
// submenu is open, the parent's highlight stays on its trigger and only
// moves when focus does. Both primitives move focus to another row only
// once the pointer has left the safe area, and close the submenu as they
// do, so the highlight agrees with the primitive's own verdict.
// ---------------------------------------------------------------------------

/** Distance from the trigger row to its submenu, in px. Both primitives
 *  measure from the row, which sits inside the popup's 4px padding, so this
 *  leaves a 2px gap between the two surfaces. */
export const SUBMENU_SIDE_OFFSET = 6;
/** Pulls the submenu up by the popup's padding (p-1), so its first row
 *  lines up with the trigger row. */
export const SUBMENU_ALIGN_OFFSET = -4;

export type DropdownSubTriggerProps = Omit<MenuItemProps, 'checked' | 'onSelect' | 'closeOnClick'>;

const ROW_SELECTOR = '[data-fluid-hover-index]';

/**
 * The parent popup's side of its submenus. Use `onMouseEnter`,
 * `onMouseMove` and `onMouseLeave` in place of the hook's own, skip
 * clearing on blur while `holding()`, and hand `onSubmenuOpenChange` to the
 * rows through the dropdown context. `open` is the parent popup's own state.
 * Svelte: `container` and `open` are getters.
 */
export function useSubmenuHost(
	container: () => HTMLElement | null | undefined,
	hover: Pick<UseFluidHoverReturn, 'setActiveIndex' | 'handlers'>,
	open: () => boolean,
) {
	const { setActiveIndex } = hover;
	const {
		onmouseenter: hoverEnter,
		onmousemove: hoverMove,
		onmouseleave: hoverLeave,
	} = hover.handlers;
	let openIndex: number | null = null;
	// Read when a submenu closes, in its trigger's effect cleanup. A pre-effect
	// refreshes it before any effect cleanup runs, so a close in the same
	// update already sees the new value.
	// Svelte: a cleanup reads state as it was when its effect ran, so it can't
	// read `open` itself.
	let parentOpen = untrack(open);
	$effect.pre(() => {
		parentOpen = open();
	});
	// The pointer's last position. While a submenu is open it is read from the
	// document: Base UI switches pointer events off on the parent while the
	// pointer crosses to the submenu, so the parent hears no moves then.
	let pointer: { x: number; y: number } | null = null;
	let stopListening: (() => void) | null = null;

	const listen = () => {
		if (stopListening) return;
		const onMove = (e: PointerEvent) => {
			pointer = { x: e.clientX, y: e.clientY };
		};
		document.addEventListener('pointermove', onMove, { capture: true, passive: true });
		stopListening = () => {
			document.removeEventListener('pointermove', onMove, { capture: true });
			stopListening = null;
		};
	};

	$effect(() => () => stopListening?.());

	const onSubmenuOpenChange = (index: number, isOpen: boolean) => {
		if (isOpen) {
			openIndex = index;
			setActiveIndex(index);
			listen();
			return;
		}
		if (openIndex !== index) return;
		openIndex = null;
		stopListening?.();
		// The whole menu is closing (a pick, Escape on Radix, a press
		// outside): leave its last highlight to fade out with it.
		if (!parentOpen) return;
		// Hand the highlight back: to the focused row (the row the primitive
		// moved to, or the trigger after ←), else to the row under the
		// pointer, else to nothing.
		const el = untrack(container);
		if (!el) return;
		const focused = (document.activeElement as HTMLElement | null)?.closest?.(ROW_SELECTOR);
		if (focused && el.contains(focused)) {
			setActiveIndex(Number(focused.getAttribute('data-fluid-hover-index')));
			return;
		}
		const p = pointer;
		const r = el.getBoundingClientRect();
		if (p && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) {
			hoverMove({ clientX: p.x, clientY: p.y } as MouseEvent);
		} else {
			setActiveIndex(null);
		}
	};

	const holding = () => openIndex !== null;

	// Entering the popup starts a fresh hover session, which re-keys the
	// highlight to fade in on the row under the pointer. A held highlight
	// stays put.
	const onMouseEnter = () => {
		if (openIndex !== null) return;
		hoverEnter();
	};

	const onMouseMove = (e: MouseEvent) => {
		pointer = { x: e.clientX, y: e.clientY };
		// The trigger stays lit while its submenu is open, whatever row the
		// pointer crosses: focus moves the highlight instead.
		if (openIndex !== null) return;
		hoverMove(e);
	};

	const onMouseLeave = () => {
		if (openIndex !== null) return;
		hoverLeave();
	};

	return { onSubmenuOpenChange, holding, onMouseEnter, onMouseMove, onMouseLeave };
}

/** Reports a trigger's submenu opening and closing to its parent popup.
 *  Svelte: the arguments are getters. */
export function useReportSubmenu(
	onSubmenuOpenChange: () => ((index: number, open: boolean) => void) | undefined,
	index: () => number,
	open: () => boolean,
) {
	$effect(() => {
		const report = onSubmenuOpenChange();
		const i = index();
		if (!open() || !report) return;
		untrack(() => report(i, true));
		return () => untrack(() => report(i, false));
	});
}
