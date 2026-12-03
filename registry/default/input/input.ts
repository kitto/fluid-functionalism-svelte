// Ported from mickadesign/fluid-functionalism registry/default/input.tsx @ 6c7bfa59
// Svelte: the component is `input.svelte`; this file keeps the class list and the props type.
import type { HTMLInputAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

// ---------------------------------------------------------------------------
// A single-line text field drawn like the Select trigger: a fixed --border
// hairline, the hover fill, and the ladder's height, padding and body text.
// Focus darkens the hairline to a neutral 40% instead of adding an accent
// ring, and it wins over the error tint while the value is being fixed.
// Pair it with Field for a label, a description and an error message.
// ---------------------------------------------------------------------------

export const inputClasses = [
	'w-full min-w-0 border border-border bg-transparent text-foreground outline-none',
	'transition-[background-color,border-color] duration-80',
	'placeholder:text-muted-foreground',
	'hover:bg-hover',
	'aria-invalid:border-destructive/50',
	// Focus wins over the error tint while the value is fixed. Tailwind sorts
	// aria-* after focus, so the invalid case needs its own stacked variant.
	'focus:border-foreground/40 aria-invalid:focus:border-foreground/40 focus:hover:bg-transparent',
	'disabled:opacity-50 disabled:pointer-events-none',
	'file:mr-2 file:cursor-pointer file:border-0 file:bg-transparent file:p-0 file:font-[inherit] file:text-[length:inherit] file:text-foreground',
];

export interface InputProps extends Omit<HTMLInputAttributes, 'size'> {
	/** Pins the field to one step of the size ladder (default 36px, compact
	 *  28px). Omitted, it follows the surrounding SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLInputElement | null;
}
