// Ported from mickadesign/fluid-functionalism registry/default/menu-item.tsx @ d26eb157
// Svelte: MenuItem is menu-item.svelte; this file keeps the context, the types and
// useControllableOpen.
import { getContext, setContext, untrack, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { FluidHoverActiveStore } from '#lib/hooks/use-fluid-hover.svelte.js';

// ---------------------------------------------------------------------------
// Dropdown context — the single shared context for every Dropdown build.
//
// It lives here rather than in the dropdown module so that (a) MenuItem stays
// primitive-free and self-contained, and (b) dropdowns built on different
// primitives (Radix, Base UI) can render side by side — each provides this
// same context object, so MenuItem resolves whichever provider actually
// wraps it. The dropdown module re-exports useDropdown from here, keeping
// its public API unchanged.
// ---------------------------------------------------------------------------

/** What a primitive's `render` snippet hands the row: spread them onto the
 *  element and render `children` inside. */
export type MenuItemElementProps = Record<string | symbol, unknown> & { children?: Snippet };

/** What MenuItem hands to the popup's primitive wrapper. `element` is the
 *  styled row div (visuals + fluid hover registration, no children); `children`
 *  is the row content (icon, label, check). The dropdown wraps them in its
 *  own Item / RadioItem primitive, so MenuItem itself stays primitive-free.
 *  Svelte: `element` is a snippet the primitive's `render` takes as is: it
 *  draws the row div with the primitive's props merged in, and the
 *  primitive's children inside. */
export interface MenuItemRenderOptions {
	/** Radio-style option (boolean `checked` on MenuItem) vs plain action item. */
	radio: boolean;
	/** Checkbox-style option: a boolean `checked` inside a multiple-selection
	 *  dropdown (`checkedIndices`). Takes precedence over `radio`. */
	checkbox: boolean;
	/** The item's checked state (radio and checkbox items). */
	checked?: boolean;
	/** The item's index — doubles as the radio value. */
	value: number;
	disabled?: boolean;
	label: string;
	closeOnClick: boolean;
	/** The row's activation (consumer onClick, then onSelect). The dropdown
	 *  hands it to its primitive item as `onClick`, never to `element`: Base
	 *  UI's Enter/Space runs the item's own onClick prop without dispatching a
	 *  DOM click, so a handler on the rendered div would only hear the mouse. */
	onActivate?: (e: MouseEvent) => void;
	element: Snippet<[MenuItemElementProps]>;
	children: Snippet;
}

export interface DropdownContextValue {
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	/** The highlighted row, read per row with `useFluidHoverSelect` so a
	 *  highlight change re-renders two rows instead of the whole menu. */
	activeStore: FluidHoverActiveStore;
	checkedIndex?: number;
	/** Multiple selection (`checkedIndices` on the dropdown): rows are
	 *  checkbox items and activating one keeps the menu open by default. */
	multiple?: boolean;
	checkedIndices?: number[];
	/** True when items render inside a Menu popup (DropdownContent), where the
	 *  primitive's Item / RadioItem own roles, roving highlight, typeahead,
	 *  and activation. MenuItem switches its rendering accordingly. */
	inMenu?: boolean;
	/** Popup-only: wraps a MenuItem's styled div in the dropdown's menu-item
	 *  primitive. Absent in the inline Dropdown panel, where MenuItem renders
	 *  its own ARIA menuitem div. */
	renderMenuItem?: Snippet<[MenuItemRenderOptions]>;
	/** Popup-only: a DropdownSubTrigger reports its submenu opening and
	 *  closing here, so the menu keeps that row lit while the pointer crosses
	 *  to the submenu and while it is inside it. */
	onSubmenuOpenChange?: (index: number, open: boolean) => void;
}

// Svelte: the context key, and `setDropdownContext` in place of `DropdownContext.Provider`.
// Pass an object whose fields are getters over the provider's state.
export const DropdownContext = Symbol('DropdownContext');

export function setDropdownContext(value: DropdownContextValue) {
	return setContext(DropdownContext, value);
}

export function useDropdown() {
	const ctx = getContext<DropdownContextValue | undefined>(DropdownContext);
	if (!ctx) throw new Error('useDropdown must be used within a Dropdown');
	return ctx;
}

/** Null-safe context read for callers that render outside a provider. */
export function useDropdownMaybe() {
	return getContext<DropdownContextValue | undefined>(DropdownContext) ?? null;
}

/**
 * Open state for DropdownMenu and DropdownSub: controlled by `open` when it
 * is passed, else local state seeded by `defaultOpen`. Either way the
 * primitive is always handed a controlled value, so the popup can play its
 * exit tween before it unmounts.
 * Svelte: the arguments are getters, and the open state comes back as a getter.
 */
export function useControllableOpen(
	openProp: () => boolean | undefined,
	defaultOpen: () => boolean,
	onOpenChange?: () => ((open: boolean) => void) | undefined,
) {
	let internalOpen = $state(untrack(defaultOpen));
	const open = $derived(openProp() !== undefined ? openProp()! : internalOpen);
	const setOpen = (next: boolean) => {
		if (untrack(openProp) === undefined) internalOpen = next;
		untrack(() => onOpenChange?.())?.(next);
	};
	return [() => open, setOpen] as const;
}

export interface MenuItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onselect'> {
	/** Optional leading icon. When omitted, the row renders text-only with no
	 *  reserved icon column. */
	icon?: IconComponent;
	label: string;
	index: number;
	/** When a boolean, the item is a radio-style option (role="menuitemradio"
	 *  with aria-checked). When undefined, it is a plain action item
	 *  (role="menuitem", no checked state announced). */
	checked?: boolean;
	onSelect?: () => void;
	disabled?: boolean;
	/** Popup-only (inside DropdownContent): whether activating the item closes
	 *  the menu. Ignored in the inline Dropdown panel. @default true */
	closeOnClick?: boolean;
	/** Content before the icon, e.g. a drag handle. Its clicks are its own:
	 *  they don't activate the item. */
	leading?: Snippet;
	/** An action that destroys something (Delete): the label and icon read
	 *  in the destructive color. */
	destructive?: boolean;
	/** The row's keyboard shortcut, shown as key caps at its end: a combo
	 *  ("⌥←", "Ctrl+K") or the keys as an array. Display only: the menu
	 *  binds nothing. */
	shortcut?: string | readonly string[];
	ref?: HTMLDivElement | null;
}
