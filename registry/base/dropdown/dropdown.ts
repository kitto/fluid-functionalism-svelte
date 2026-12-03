// Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ 6c7bfa59
// Svelte: one component per file in this folder; this file keeps the types and the menu context.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { MenuPositionerProps, MenuRootActions } from '@mattpilott/base-ui-svelte/menu';
import type { SizeVariant } from '#lib/size-context/index.js';

export interface DropdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	children?: Snippet;
	checkedIndex?: number;
	/** Multiple selection: the checked rows. Rows become checkbox items and
	 *  contiguous runs share one merged background (see CheckboxGroup). */
	checkedIndices?: number[];
	/** Pins the panel's rows to one step of the size ladder (default 36px,
	 *  compact 28px — see /docs/sizes). Omitted, they follow the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}

export type DropdownMenuActions = MenuRootActions;

export interface DropdownMenuContextValue {
	readonly open: boolean;
	actionsRef: { current: DropdownMenuActions | null };
	/** Set by DropdownSub: the content is a submenu. */
	sub: boolean;
	/** The menu opened from hovering an openOnHover trigger. */
	openedByHoverRef?: { current: boolean };
}

const DropdownMenuContext = Symbol('DropdownMenuContext');

export const setDropdownMenuContext = (value: DropdownMenuContextValue) =>
	setContext(DropdownMenuContext, value);

export function useDropdownMenuContext() {
	const ctx = getContext<DropdownMenuContextValue | undefined>(DropdownMenuContext);
	if (!ctx) throw new Error('DropdownMenu compound components must be inside <DropdownMenu>');
	return ctx;
}

export interface DropdownMenuProps {
	children?: Snippet;
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	disabled?: boolean;
	/** Pins trigger-side content and the portalled popup rows to one step of
	 *  the size ladder (default 36px, compact 28px — see /docs/sizes).
	 *  Omitted, they follow the surrounding SizeProvider. */
	size?: SizeVariant;
}

export type LitBy = 'open' | 'pointer' | 'keyboard';

export interface DropdownContentProps {
	children?: Snippet;
	class?: string;
	/** Index of the checked item. Drives the animated selected background and
	 *  the radio-group value announced to assistive tech. */
	checkedIndex?: number;
	/** Multiple selection: the checked rows. Rows become checkbox items that
	 *  keep the menu open when toggled, and contiguous runs share one merged
	 *  background (see CheckboxGroup). */
	checkedIndices?: number[];
	side?: MenuPositionerProps['side'];
	align?: MenuPositionerProps['align'];
	sideOffset?: number;
	/** Shift along the trigger edge, in px. */
	alignOffset?: number;
	/** Keeps the popup inside this element's box rather than the window's
	 *  (a table's, a panel's): it shifts or flips to stay within. */
	collisionBoundary?: Element | null;
	/** Space kept from the boundary's edges, in px. @default 0 */
	collisionPadding?: number;
	ref?: HTMLDivElement | null;
}

export interface DropdownSubProps {
	children?: Snippet;
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
}

export type DropdownSubContentProps = Omit<DropdownContentProps, 'side' | 'align'>;
