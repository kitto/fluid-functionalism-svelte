// Ported from mickadesign/fluid-functionalism registry/default/input-group.tsx @ 033f95e7
// Svelte: the components are `input-group.svelte` and `input-field.svelte`; this file keeps the
// context and the props types.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes, HTMLInputAttributes } from 'svelte/elements';
import type { IconComponent } from '#lib/icon-context/index.js';
import type { SizeVariant } from '#lib/size-context/index.js';

// ---------------------------------------------------------------------------
// InputGroup stacks labelled text fields that share one fluid hover scope.
// Each field keeps the Select trigger's hairline: a fixed --border ring at
// rest, the hover fill on the field under the pointer, and a darker neutral
// ring while focused. There is no separate highlight element: each field
// draws its own state.
// ---------------------------------------------------------------------------

export interface InputGroupContextValue {
	registerItem: (index: number, element: HTMLElement | null) => void;
	readonly activeIndex: number | null;
}

const InputGroupContext = Symbol('InputGroupContext');

export const setInputGroupContext = (value: InputGroupContextValue) =>
	setContext(InputGroupContext, value);

export function useInputGroup() {
	const ctx = getContext<InputGroupContextValue | undefined>(InputGroupContext);
	if (!ctx) throw new Error('useInputGroup must be used within an InputGroup');
	return ctx;
}

export interface InputGroupProps extends HTMLAttributes<HTMLDivElement> {
	children: Snippet;
	/** Pins the group's fields to one step of the size ladder (default 36px,
	 *  compact 28px). Omitted, they follow the surrounding SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}

export interface InputFieldProps extends Omit<
	HTMLInputAttributes,
	'onchange' | 'value' | 'size' | 'class'
> {
	label: string;
	/** Keep the label for assistive tech but don't render it — for inline
	 *  fields (a toolbar search) where the placeholder carries the meaning. */
	labelHidden?: boolean;
	placeholder?: string;
	icon?: IconComponent;
	index: number;
	/** Svelte: bindable (`bind:value`), as Input's `value` is. */
	value: string;
	onChange?: (value: string) => void;
	error?: string;
	disabled?: boolean;
	class?: string;
	ref?: HTMLDivElement | null;
}
