// Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ 033f95e7
// Svelte: the components are `combobox*.svelte`; this file keeps the types, the contexts, the
// item helpers and the field classes they share.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes, HTMLInputAttributes } from 'svelte/elements';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '#lib/utils.js';
import type { FluidHoverActiveStore } from '#lib/hooks/use-fluid-hover.svelte.js';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { SizeVariant } from '#lib/size-context/index.js';

// ---------------------------------------------------------------------------
// Combobox
//
// A text field that filters a list as you type. Built on Base UI's Combobox
// primitive, which owns the filtering, the combobox/listbox ARIA wiring
// (aria-activedescendant — the input keeps focus while arrows move a
// highlight through the rows), positioning, dismissal, and the hidden form
// input. This layer keeps the fluid-hover overlays, the spring open/
// close animation (every close calls preventUnmountOnClose, and the content
// releases the unmount through actionsRef once the exit spring ends), and
// the animated checkmark — the same visuals as Select.
//
// Items are data: pass `items` to the root and render rows from the
// ComboboxList function child. String items are their own value and label;
// object items carry `{ value, label }` plus anything else you need.
// ---------------------------------------------------------------------------

export type ComboboxItemData = string | { value: string; label: string };

export function itemValue(item: ComboboxItemData): string {
	return typeof item === 'string' ? item : item.value;
}

export function itemLabel(item: ComboboxItemData): string {
	return typeof item === 'string' ? item : item.label;
}

// The create row is one more item in the list the primitive filters and
// highlights, so Enter and the arrows reach it like any row. Its value can't
// collide with a consumer's; its label is the query it would create.
export const CREATE_VALUE = '\u0000create';

export function isCreateItem(item: ComboboxItemData): boolean {
	return itemValue(item) === CREATE_VALUE;
}

/** Svelte: a string or a snippet, for upstream's ReactNode. */
export type ComboboxNode = string | Snippet;

export function defaultCreateLabel(query: string): ComboboxNode {
	return `Create “${query}”`;
}

export type ComboboxValue<Multiple extends boolean> = Multiple extends true ? string[] : string;

export interface ComboboxActions {
	unmount: () => void;
	close: () => void;
}

export interface ComboboxContextValue {
	/** Selected values — one entry in single mode, any number in multiple. */
	readonly values: string[];
	readonly multiple: boolean;
	readonly inputValue: string;
	readonly open: boolean;
	actionsRef: { current: ComboboxActions | null };
	/** The field (input group or chips container) the popup anchors to.
	 *  Svelte: a `{ current }` box the field fills in, for a React ref. */
	anchorRef: { current: HTMLDivElement | null };
	readonly disabled: boolean;
	readonly itemsByValue: Map<string, ComboboxItemData>;
	/** The create row's label for the current query; null while no row is
	 *  offered. */
	readonly createRow: ComboboxNode | null;
	/** `hideSelected` has emptied the list with nothing typed: every item is
	 *  a chip already. */
	readonly allSelected: boolean;
	/** Svelte: the highlight, read through the root context (see Highlight). */
	readonly highlight: Highlight | null;
}

const ComboboxContext = Symbol('ComboboxContext');

export const setComboboxContext = (value: ComboboxContextValue) =>
	setContext(ComboboxContext, value);

/** Highlighted row (the primitive's active index over the rendered rows)
 *  and whether a keyboard/auto highlight put it there — pointer highlights
 *  are left to fluid hover. Its own context so a per-pointer highlight
 *  re-renders the list, not the field and every row.
 *  Svelte: a getter on the root context; only its readers re-run. */
export interface Highlight {
	index: number;
	keyboard: boolean;
	/** Put there by the list itself (autoHighlight), not by a key. */
	auto: boolean;
}

export function useComboboxContext() {
	const ctx = getContext<ComboboxContextValue | undefined>(ComboboxContext);
	if (!ctx) throw new Error('Combobox compound components must be inside <Combobox>');
	return ctx;
}

// Content context for fluid hover
export interface ComboboxContentContextValue {
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	activeStore: FluidHoverActiveStore;
}

const ComboboxContentContext = Symbol('ComboboxContentContext');

export const setComboboxContentContext = (value: ComboboxContentContextValue) =>
	setContext(ComboboxContentContext, value);

export function useComboboxContentContext() {
	return getContext<ComboboxContentContextValue | undefined>(ComboboxContentContext) ?? null;
}

// Each rendered row learns its index from the list, so consumers never
// number rows by hand.
// Svelte: a getter, since a row keeps its component while filtering moves it.
const ComboboxItemIndexContext = Symbol('ComboboxItemIndexContext');

export const setComboboxItemIndex = (index: () => number) =>
	setContext(ComboboxItemIndexContext, index);

export function useComboboxItemIndex(): () => number {
	return getContext<(() => number) | undefined>(ComboboxItemIndexContext) ?? (() => 0);
}

// ---------------------------------------------------------------------------
// Combobox (root)
// ---------------------------------------------------------------------------

export interface ComboboxProps<
	T extends ComboboxItemData = ComboboxItemData,
	Multiple extends boolean = false,
> {
	children: Snippet;
	/** The options. Strings, or `{ value, label, … }` objects. */
	items: readonly T[];
	/** Select any number of items; pair with ComboboxChips for the field.
	 *  Values become `string[]`. @default false */
	multiple?: Multiple;
	/** Selected value(s): a string ("" = none), or an array when `multiple`. */
	value?: ComboboxValue<Multiple>;
	defaultValue?: ComboboxValue<Multiple>;
	onValueChange?: (value: ComboboxValue<Multiple>) => void;
	/** Match an item against the typed query. Defaults to a case-insensitive
	 *  "contains" on the label. */
	filter?: (item: T, query: string) => boolean;
	/** Offer a last row that creates what was typed, whenever the query
	 *  matches no item's label exactly. Called with the trimmed query. Add the
	 *  new item to `items` and return it to select it. */
	onCreate?: (query: string) => T | void;
	/** The create row's label. @default (query) => `Create “${query}”` */
	createLabel?: (query: string) => ComboboxNode;
	/** Multiple only: selected items leave the list, so it reads as what is
	 *  left to add. The chips are then the only way to deselect.
	 *  @default false */
	hideSelected?: boolean;
	disabled?: boolean;
	name?: string;
	required?: boolean;
	/** Pins field and popup to one step of the size ladder (default 36px,
	 *  compact 28px — see /docs/sizes). Omitted, both follow the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
}

export function toValues(v: string | readonly string[] | undefined): string[] {
	if (v === undefined) return [];
	if (Array.isArray(v)) return v as string[];
	return v === '' ? [] : [v as string];
}

// ---------------------------------------------------------------------------
// ComboboxInput — the field: leading icon, text input, clear ✕, chevron.
// ---------------------------------------------------------------------------

// The first row is highlighted the moment the list opens and follows the
// query as it filters, so Enter always has a target. AriaCombobox accepts
// "always" for this; ComboboxRoot's prop type still says boolean.
export const ALWAYS_HIGHLIGHT = 'always' as unknown as boolean;

export const fieldVariants = cva(
	[
		'group flex items-center ring-1 cursor-text',
		// Listed, never `all`: the chips field springs its height, and size or
		// padding changes must snap instead of easing against that spring.
		'transition-[color,background-color,border-radius,box-shadow,opacity] duration-80',
		'data-[disabled]:opacity-50 data-[disabled]:pointer-events-none',
	],
	{
		variants: {
			variant: {
				// Framed at rest; the fills step up on hover and focus like an
				// input field.
				bordered: 'ring-border bg-transparent hover:bg-muted/50 focus-within:bg-card',
				// Invisible at rest — the InputGroup field ladder: muted fill +
				// ring on hover, card fill when focused.
				borderless:
					'ring-transparent bg-transparent hover:bg-muted/50 hover:ring-border focus-within:bg-card focus-within:ring-border',
			},
		},
		defaultVariants: {
			variant: 'bordered',
		},
	},
);

// The clear and chevron buttons share one quiet style; they sit inside the
// field's ring so they need no frame of their own.
// Chips and the small buttons inside the field follow the shape: round for
// pill, 1px for sharp. Rounded keeps each class's own radius.
export const chipRadius = { pill: 'rounded-full', rounded: 'rounded-md', sharp: 'rounded-[1px]' };
export const fieldButtonRadius = { pill: 'rounded-full', rounded: '', sharp: 'rounded-[1px]' };

export const fieldButtonClass =
	'flex shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors duration-80 hover:text-foreground focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] data-[disabled]:pointer-events-none';
// The clear ✕ is a real icon button: the hover fill says "press me", where
// the chevron beside it only decorates the field it belongs to.
export const clearButtonClass = cn(
	fieldButtonClass,
	'hover:bg-hover active:bg-active transition-[color,background-color]',
);
// The clear target grows to the field's full height, and only 2px sideways so
// it never reaches the chevron across the gap.
export const clearHitArea = (compact: boolean) =>
	cn(
		'relative before:absolute before:-inset-x-0.5',
		compact ? 'before:-inset-y-1' : 'before:-inset-y-1.5',
	);
// A chip's ✕ sits on the chip's own hover-tinted fill, so it steps up a notch.
// The 16/20px × grows by the chip's own 2px edge (a pseudo-element), so the
// target reaches the chip's full height without overlapping the next chip.
export const chipRemoveClass = cn(
	fieldButtonClass,
	'relative rounded hover:bg-active before:absolute before:-inset-0.5',
);

export interface ComboboxFieldProps
	extends
		Omit<HTMLInputAttributes, 'size' | 'value' | 'defaultValue' | 'onchange' | 'children'>,
		VariantProps<typeof fieldVariants> {
	icon?: IconComponent;
	placeholder?: string;
	error?: string;
	/** Render a ✕ that clears the selection and query. Its slot is always
	 *  reserved so the field never changes width. @default false */
	clearable?: boolean;
	/** Size override for the field alone. Prefer the `size` prop on <Combobox>
	 *  (or a surrounding SizeProvider) so the popup matches. */
	size?: SizeVariant;
	ref?: HTMLInputElement | null;
}

export type ComboboxInputProps = ComboboxFieldProps;

// ---------------------------------------------------------------------------
// ComboboxChips — the multiple-selection field: one chip per selected item
// ahead of the text input, wrapping onto new lines as they accumulate.
// Backspace in an empty input removes the last chip; ArrowLeft walks into
// the chips, where Backspace/Delete removes the focused one.
// ---------------------------------------------------------------------------

export type ComboboxChipsProps = ComboboxFieldProps;

// ---------------------------------------------------------------------------
// ComboboxContent — the popup surface. Holds ComboboxEmpty and ComboboxList.
// ---------------------------------------------------------------------------

export interface ComboboxContentProps {
	class?: string;
	children: Snippet;
	side?: 'top' | 'bottom' | 'left' | 'right' | 'inline-start' | 'inline-end';
	align?: 'start' | 'center' | 'end';
	sideOffset?: number;
	/** Keeps the popup inside this element's box rather than the window's
	 *  (a table's, a panel's): it shifts or flips to stay within. */
	collisionBoundary?: Element | null;
	/** Space kept from the boundary's edges, in px. @default 0 */
	collisionPadding?: number;
	ref?: HTMLDivElement | null;
}

// ---------------------------------------------------------------------------
// ComboboxList — renders a row per matching item, carrying the fluid hover
// hover overlays and the animated selected background / focus ring.
// ---------------------------------------------------------------------------

export interface ComboboxListProps<T extends ComboboxItemData = ComboboxItemData> {
	class?: string;
	/** Render one row per matching item: `(item, index) => <ComboboxItem …/>`.
	 *  Svelte: a snippet that takes the item and its index. */
	children: Snippet<[item: T, index: number]>;
	ref?: HTMLDivElement | null;
}

// ---------------------------------------------------------------------------
// ComboboxItem
// ---------------------------------------------------------------------------

export interface ComboboxItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	icon?: IconComponent;
	/** The item's value — a string item itself, or an object item's `value`. */
	value: string;
	disabled?: boolean;
	children?: Snippet;
	ref?: HTMLElement | null;
}

// ---------------------------------------------------------------------------
// ComboboxEmpty — shown in place of the list when nothing matches.
// ---------------------------------------------------------------------------

export interface ComboboxEmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	children?: Snippet;
	/** Shown instead of the children when `hideSelected` has emptied the
	 *  list with nothing typed: every item is a chip already. */
	allSelected?: ComboboxNode;
	ref?: HTMLDivElement | null;
}
