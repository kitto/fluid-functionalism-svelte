// Ported from mickadesign/fluid-functionalism registry/default/textarea.tsx @ 6c7bfa59
// Svelte: the component is `textarea.svelte`; this file keeps the props type.
import type { HTMLTextareaAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

export interface TextareaProps extends HTMLTextareaAttributes {
	/** Pins the text and padding to one step of the size ladder. Omitted, it
	 *  follows the surrounding SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLTextAreaElement | null;
}
