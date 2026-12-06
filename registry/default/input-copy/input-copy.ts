// Ported from mickadesign/fluid-functionalism registry/default/input-copy.tsx @ 033f95e7 (types)
import type { HTMLAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

export type InputCopyVariant = 'icon' | 'button';
export type InputCopyAlign = 'right' | 'left';

export interface InputCopyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	/** The value to display and copy to clipboard. */
	value: string;
	/** Optional label displayed above the input. */
	label?: string;
	/** Callback fired after the value is copied. */
	onCopy?: () => void;
	/** Whether the component is disabled. */
	disabled?: boolean;
	/** Display variant: icon-only with tooltip, or button with label. */
	variant?: InputCopyVariant;
	/** Position of the copy action relative to the value. */
	align?: InputCopyAlign;
	/** Pins the field to one step of the size ladder (default 36px, compact
	 *  28px). Omitted, it follows the surrounding SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}
