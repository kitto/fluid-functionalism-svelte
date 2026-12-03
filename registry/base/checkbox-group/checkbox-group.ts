// Ported from mickadesign/fluid-functionalism registry/base/checkbox-group.tsx @ 6c7bfa59
// Svelte: the components are `checkbox-group.svelte` and `checkbox-item.svelte`; this file keeps
// the types, the group context and the pointer-focus flag they share.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

// True only while a row's mousedown handler moves focus onto the row. Chrome
// reports a focus() call from script as :focus-visible, so without this flag
// every click would draw the keyboard focus ring. focus() fires its focus
// events synchronously, so the flag never outlives that one call.
// Svelte: a box, so the group and its rows share one flag across files.
export const pointerFocusRedirect = { current: false };

export interface CheckboxGroupContextValue {
	registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
	readonly activeIndex: number | null;
}

const CheckboxGroupContext = Symbol('CheckboxGroupContext');

export const setCheckboxGroupContext = (value: CheckboxGroupContextValue) =>
	setContext(CheckboxGroupContext, value);

export function useCheckboxGroup() {
	const ctx = getContext<CheckboxGroupContextValue | undefined>(CheckboxGroupContext);
	if (!ctx) throw new Error('useCheckboxGroup must be used within a CheckboxGroup');
	return ctx;
}

export interface CheckboxGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	children: Snippet;
	/** Checked row indices. The group needs the whole set, not just each row's
	 *  `checked`, to merge contiguous rows into one background. */
	checkedIndices: Set<number>;
	/** Pins the group's rows to one step of the size ladder (default 36px,
	 *  compact 28px). Omitted, it follows the surrounding
	 *  SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}

export interface CheckboxItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	label: string;
	index: number;
	checked: boolean;
	onToggle: () => void;
	ref?: HTMLDivElement | null;
}
