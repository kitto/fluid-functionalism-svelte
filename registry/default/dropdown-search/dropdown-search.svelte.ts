// Ported from mickadesign/fluid-functionalism registry/default/dropdown-search.tsx @ 1f716642
// Svelte: DropdownSearch and DropdownEmpty are their own files; this file keeps the host hook,
// its context and the helpers they share.
import { getContext, setContext, untrack } from 'svelte';

// ---------------------------------------------------------------------------
// Search inside a dropdown menu.
//
// DropdownSearch is a text field pinned to the top of a DropdownContent popup.
// It is controlled: the consumer filters the MenuItems it renders against
// `value`, so the list can be re-indexed freely (fluid hover keys on the
// indices of whatever is currently mounted). Two things make a field inside a
// menu behave:
//
//   1. The menu primitive's typeahead must not steal keystrokes from the
//      field — every typing key stops propagating at the input.
//   2. Typing while a ROW is focused must land in the field: the popup
//      hosts a capture-phase keydown handler (useDropdownSearchHost) that
//      refocuses the input and appends the character.
//
// Arrow keys leave the field for the list (first / last row) and arrowing
// off either end of the list comes back to it, so the field is one stop in
// the ring of rows. While the field has focus no row is highlighted: the
// field is the active stop, like a row, it just draws no background of its
// own. So Enter in the field picks nothing (only a row you arrowed onto
// activates), and Escape closes the menu as usual.
// ---------------------------------------------------------------------------

export interface SearchHandle {
	input: HTMLInputElement | null;
	/** Whether the field takes focus when the popup opens. */
	autoFocus: boolean;
	append: (text: string) => void;
	deleteBackward: () => void;
}

export interface DropdownSearchHostValue {
	register: (handle: SearchHandle) => () => void;
	/** Whether the popup is open. Popups stay mounted through their exit
	 *  animation, so the field watches this rather than its own mount. */
	readonly open: boolean;
}

// Svelte: the context key, set with `setDropdownSearchHostContext` (React: the Provider).
export const DropdownSearchHostContext = Symbol('DropdownSearchHostContext');
export const setDropdownSearchHostContext = (host: DropdownSearchHostValue) =>
	setContext(DropdownSearchHostContext, host);
export const useDropdownSearchHostContext = () =>
	getContext<DropdownSearchHostValue | undefined>(DropdownSearchHostContext) ?? null;

const ROW_SELECTOR = [
	'[role="menuitem"]:not([aria-disabled="true"])',
	'[role="menuitemradio"]:not([aria-disabled="true"])',
	'[role="menuitemcheckbox"]:not([aria-disabled="true"])',
].join(', ');

const ANY_ROW = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]';

/** Whether `a` comes before `b` in the document. */
function precedes(a: Node, b: Node) {
	return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

export function menuRows(from: HTMLElement | null): HTMLElement[] {
	const menu = from?.closest<HTMLElement>('[role="menu"]');
	return menu ? Array.from(menu.querySelectorAll<HTMLElement>(ROW_SELECTOR)) : [];
}

/** The box the rows sit in: the search field's parent, skipping
 *  display:contents wrappers (the menu's radio group) that have no box. */
export function rowsBox(from: HTMLElement | null): HTMLElement | null {
	let el = from?.closest<HTMLElement>('.group\\/search')?.parentElement ?? null;
	while (el && getComputedStyle(el).display === 'contents') el = el.parentElement;
	return el;
}

/** Scroll the menu's scrolling list back to its top. The walk stops at the
 *  menu, so a list that fits never scrolls the page. */
function scrollToTop(row: HTMLElement) {
	const menu = row.closest<HTMLElement>('[role="menu"]');
	for (let el = row.parentElement; el && menu?.contains(el); el = el.parentElement) {
		const { overflowY } = getComputedStyle(el);
		if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) {
			el.scrollTop = 0;
			return;
		}
	}
}

/**
 * Hosts a DropdownSearch inside a popup. Returns the context value to
 * provide, a capture-phase keydown handler for the popup element, and
 * `hasSearch()` / `searchMounted` for decisions that depend on a field
 * being present.
 * Svelte: `open` is a getter, and the result is a live object.
 */
export function useDropdownSearchHost(open: () => boolean) {
	let handle: SearchHandle | null = null;
	// Reactive twin of the handle, for render-time decisions (the popup drops its
	// scroll fade while a field is pinned at the top).
	let searchMounted = $state(false);

	const register = (next: SearchHandle) => {
		handle = next;
		searchMounted = true;
		return () => {
			if (handle === next) {
				handle = null;
				searchMounted = false;
			}
		};
	};

	const host: DropdownSearchHostValue = {
		register,
		get open() {
			return open();
		},
	};

	// Typing on a focused row: redirect the character (or Backspace) into the
	// field. Space is left alone: on a row it activates the item, which is
	// what a menu user expects once they have arrowed down. Arrowing off the
	// first or last row returns to the field instead of stopping (Radix) or
	// wrapping past it (Base UI), mirroring the field's own ↓ / ↑.
	const onKeyDownCapture = (e: KeyboardEvent) => {
		if (!handle?.input) return;
		if (e.target === handle.input) return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
			const target = e.target instanceof HTMLElement ? e.target : null;
			if (!target?.matches(ANY_ROW)) return;
			const up = e.key === 'ArrowUp';
			const rows = menuRows(target);
			const edge = up ? rows[0] : rows[rows.length - 1];
			// At or past the first / last enabled row. Base UI lets arrows land on
			// a disabled row (Radix skips them), so a disabled row beyond the edge
			// leads back to the field too.
			const pastEdge =
				!edge || edge === target || (up ? precedes(target, edge) : precedes(edge, target));
			if (pastEdge) {
				e.preventDefault();
				e.stopPropagation();
				handle.input.focus();
				// The field sits before the first row, so coming back to it from the
				// bottom of a long list returns the list to its top, where the next
				// ↓ lands.
				scrollToTop(target);
			}
		} else if (e.key.length === 1 && e.key !== ' ') {
			e.preventDefault();
			e.stopPropagation();
			handle.input.focus();
			handle.append(e.key);
		} else if (e.key === 'Backspace') {
			e.preventDefault();
			e.stopPropagation();
			handle.input.focus();
			handle.deleteBackward();
		}
	};

	/** Whether a search field is mounted in the popup right now. */
	const hasSearch = () => handle !== null;

	/** Whether a mounted field takes focus when the popup opens, a frame after
	 *  the primitive's own open autofocus. */
	const searchTakesFocus = () => untrack(() => handle?.autoFocus) ?? false;

	return {
		host,
		hasSearch,
		searchTakesFocus,
		get searchMounted() {
			return searchMounted;
		},
		onKeyDownCapture,
	};
}
