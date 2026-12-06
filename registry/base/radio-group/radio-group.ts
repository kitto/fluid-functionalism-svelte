// Ported from mickadesign/fluid-functionalism registry/base/radio-group.tsx @ 033f95e7
// Svelte: the components are `radio-group.svelte` and `radio-item.svelte`; this file keeps the
// types, the group context and the pointer-focus flag they share.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

// True only while a row's mousedown handler moves focus onto the row. Chrome
// reports a focus() call from script as :focus-visible, so without this flag
// every click would draw the keyboard focus ring. focus() fires its focus
// events synchronously, so the flag never outlives that one call.
// Svelte: a box, so the group and its rows share one flag across files.
export const pointerFocusRedirect = { current: false };

/** Svelte: what a row tells its group, for upstream's scan of the group's children. */
export interface RadioItemEntry {
	/** The row's `index`: its place among the group's rows. */
	index: () => number;
	value: () => string | undefined;
	selected: () => boolean | undefined;
}

export interface RadioGroupContextValue {
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	/** Svelte: a row announces its `value` and `selected`; returns its removal. */
	addItem: (entry: RadioItemEntry) => () => void;
	readonly activeIndex: number | null;
	readonly selectedIndex: number | null;
	readonly selectedValue?: string;
	readonly onValueChange?: (value: string) => void;
	/** Whether any item in the group is currently selected. Drives the roving
	 *  tabindex fallback: with no selection, the first item must stay tabbable
	 *  or the whole group becomes unreachable by keyboard. */
	readonly hasSelection: boolean;
}

const RadioGroupContext = Symbol('RadioGroupContext');

export const setRadioGroupContext = (value: RadioGroupContextValue) =>
	setContext(RadioGroupContext, value);

export function useRadioGroupContext() {
	const ctx = getContext<RadioGroupContextValue | undefined>(RadioGroupContext);
	if (!ctx) throw new Error('useRadioGroup must be used within a RadioGroup');
	return ctx;
}

export interface RadioGroupProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'children' | 'onselect'
> {
	children: Snippet;
	selectedIndex?: number;
	value?: string;
	onValueChange?: (value: string) => void;
	/** Pins the group's rows to one step of the size ladder (default 36px,
	 *  compact 28px). Omitted, it follows the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}

export interface RadioItemProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'children' | 'onselect'
> {
	label: string;
	index: number;
	selected?: boolean;
	onSelect?: () => void;
	value?: string;
	ref?: HTMLDivElement | null;
}
