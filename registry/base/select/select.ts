// Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ 033f95e7
// Svelte: the components are `select*.svelte`; this file keeps the types, the contexts and
// the trigger variants they share.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import { cva, type VariantProps } from 'class-variance-authority';
import type { FluidHoverActiveStore } from '#lib/hooks/use-fluid-hover.svelte.js';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { SizeVariant } from '#lib/size-context/index.js';

// ---------------------------------------------------------------------------
// Select context
//
// Built on Base UI's Select primitive, which owns positioning (collision
// flipping, anchor tracking), dismissal (outside press, focus-out, Escape
// nesting inside dialogs), list keyboard navigation + typeahead, combobox
// ARIA, and the hidden form input. This layer keeps the
// fluid-hover overlays, the spring open/close animation (every close calls
// preventUnmountOnClose, and the content releases the unmount through
// actionsRef once the exit spring ends), and the animated checkmark.
// ---------------------------------------------------------------------------

// How long a selection holds the popup open before closing, so the
// acknowledgment — the checkmark drawing in and the selected background
// springing to the picked row — is visible instead of being cut off by the
// ~60ms close fade. Escape and outside presses still close immediately.
export const selectionAckMs = 300;

export interface SelectActions {
	unmount: () => void;
	close: () => void;
}

export interface SelectContextValue {
	readonly value: string;
	readonly open: boolean;
	actionsRef: { current: SelectActions | null };
	/** Svelte: where the collecting pass hands each item over (see SelectCollector). */
	collect: SelectCollector['add'];
}

const SelectContext = Symbol('SelectContext');

export const setSelectContext = (value: SelectContextValue) => setContext(SelectContext, value);

export function useSelectContext() {
	const ctx = getContext<SelectContextValue | undefined>(SelectContext);
	if (!ctx) throw new Error('Select compound components must be inside <Select>');
	return ctx;
}

// Content context for fluid hover
export interface SelectContentContextValue {
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	activeStore: FluidHoverActiveStore;
	readonly checkedIndex?: number;
}

const SelectContentContext = Symbol('SelectContentContext');

export const setSelectContentContext = (value: SelectContentContextValue) =>
	setContext(SelectContentContext, value);

export function useSelectContentContext() {
	return getContext<SelectContentContextValue | undefined>(SelectContentContext) ?? null;
}

// Svelte: upstream walks the children tree for SelectItem `{ value, label }` pairs, passed to
// Base UI's `items` so the trigger can show the label of an initial value before the popup has
// ever mounted (items only render while open). A Svelte component can't read its children, so
// the Select renders its children once more, before the primitive's Root, in a collecting pass:
// there each SelectItem hands its value and label to the Select, SelectContent renders only its
// children, and every other Select part draws nothing. Running before the Root, the pass also
// gives the server-rendered trigger its label.
export interface SelectCollector {
	/** The item's pair reads its props through getters, so it stays current. */
	add: (item: { value: string; label: Snippet }) => () => void;
}

const SelectCollectorContext = Symbol('SelectCollectorContext');

export const setSelectCollector = (value: SelectCollector | null) =>
	setContext(SelectCollectorContext, value);

export function useSelectCollector() {
	return getContext<SelectCollector | null | undefined>(SelectCollectorContext) ?? null;
}

export interface SelectProps {
	children: Snippet;
	value?: string;
	defaultValue?: string;
	onValueChange?: (value: string) => void;
	disabled?: boolean;
	name?: string;
	required?: boolean;
	/** Pins trigger and popup to one step of the size ladder (default 36px,
	 *  compact 28px — see /docs/sizes). Omitted, both follow the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
}

// ---------------------------------------------------------------------------
// SelectTrigger
// ---------------------------------------------------------------------------

export const triggerVariants = cva(
	[
		'group inline-flex items-center justify-between outline-none cursor-pointer',
		// Listed, never `all`: a size change snaps instead of easing the
		// trigger's height and padding.
		'transition-[color,background-color,border-radius,box-shadow,opacity] duration-80',
		'disabled:opacity-50 disabled:pointer-events-none',
		'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
	],
	{
		variants: {
			variant: {
				bordered:
					// Held while its list is open: the pointer has left for the list.
					'border border-border bg-transparent text-foreground hover:bg-hover data-[popup-open]:bg-active',
				borderless:
					'border border-transparent bg-transparent text-foreground hover:bg-hover data-[popup-open]:bg-active',
			},
		},
		defaultVariants: {
			variant: 'bordered',
		},
	},
);

export interface SelectTriggerProps
	extends Omit<HTMLButtonAttributes, 'children'>, VariantProps<typeof triggerVariants> {
	icon?: IconComponent;
	placeholder?: string;
	error?: string;
	/** Size override for the trigger alone. Prefer the `size` prop on <Select>
	 *  (or a surrounding SizeProvider) so the popup matches. */
	size?: SizeVariant;
	ref?: HTMLElement | null;
}

export interface SelectContentProps {
	class?: string;
	children: Snippet;
	ref?: HTMLDivElement | null;
}

export interface SelectItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	icon?: IconComponent;
	index: number;
	value: string;
	disabled?: boolean;
	children: Snippet;
	ref?: HTMLElement | null;
}

export type SelectGroupProps = HTMLAttributes<HTMLDivElement>;
export type SelectLabelProps = HTMLAttributes<HTMLDivElement> & { ref?: HTMLDivElement | null };
export type SelectSeparatorProps = HTMLAttributes<HTMLDivElement> & {
	ref?: HTMLDivElement | null;
};
