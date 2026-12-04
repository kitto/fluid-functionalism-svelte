// Ported from mickadesign/fluid-functionalism registry/default/context-menu.tsx @ 6c7bfa59 (types and context)
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { DropdownContentProps } from '#lib/components/ui/dropdown/index.js';

// ContextMenu is the Dropdown opened where you right-click. A zero-size
// trigger is placed at the pointer and the menu opens from it, so the
// items are the Dropdown's own (MenuItem, DropdownSub, DropdownSearch,
// DropdownSeparator…), with its hover, keys, submenus and motion, on
// whichever flavor the Dropdown is.

export interface Point {
	x: number;
	y: number;
}

export interface ContextMenuContextValue {
	open: (point: Point, from: HTMLElement | null, triggerId: string) => void;
	/** The trigger whose menu is open. */
	readonly openId: string | null;
}

// Svelte: a context key and get/set helpers in place of createContext.
const ContextMenuContext = Symbol('ContextMenuContext');

export function setContextMenuContext(value: ContextMenuContextValue) {
	return setContext(ContextMenuContext, value);
}

export function useContextMenuContext(): ContextMenuContextValue {
	const ctx = getContext<ContextMenuContextValue | undefined>(ContextMenuContext);
	if (!ctx) throw new Error('ContextMenuTrigger must be inside <ContextMenu>');
	return ctx;
}

export interface ContextMenuProps {
	children: Snippet;
	/** Called as the menu opens and closes. */
	onOpenChange?: (open: boolean) => void;
	/** Right-clicks keep the browser's own menu. */
	disabled?: boolean;
	/** Pins the menu's rows to one step of the size ladder. */
	size?: SizeVariant;
}

/** Text fields keep the browser's menu (paste, spelling). */
export const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable=false])';

/** What a `render` snippet spreads on its element: the area's handlers and
 *  attributes, `data-open` included. */
export type ContextMenuTriggerRenderProps = HTMLAttributes<HTMLElement> & {
	'data-open'?: '';
};

export interface ContextMenuTriggerProps extends HTMLAttributes<HTMLElement> {
	/** The element that opens the menu, in place of the default div. The
	 *  snippet spreads the props it receives on its element. The trigger's
	 *  own `oncontextmenu` and `onkeydown` run first.
	 *  Svelte: a snippet, for upstream's cloned ReactElement. */
	render?: Snippet<[ContextMenuTriggerRenderProps]>;
	/** Which right-clicked elements open the menu; the rest keep the
	 *  browser's. Text fields always keep the browser's. */
	filter?: (target: Element) => boolean;
	disabled?: boolean;
}

export type ContextMenuContentProps = Omit<DropdownContentProps, 'side' | 'align'>;
