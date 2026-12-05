// Ported from mickadesign/fluid-functionalism registry/base/checkbox.tsx @ 033f95e7
// Svelte: the component is `checkbox.svelte`; this file keeps the props type.
import type { CheckboxRootProps } from '@mattpilott/base-ui-svelte/checkbox';
import type { SizeVariant } from '#lib/size-context/index.js';

export interface CheckboxProps extends Omit<
	CheckboxRootProps,
	'checked' | 'defaultChecked' | 'onCheckedChange' | 'class' | 'children'
> {
	/** Svelte: bindable. */
	checked?: boolean;
	defaultChecked?: boolean;
	/** Shows a dash instead of the check: some, not all, of what this box
	 *  stands for is on (a select-all over a partial selection). Clicking
	 *  it reports `true`. */
	indeterminate?: boolean;
	onCheckedChange?: (checked: boolean) => void;
	class?: string;
	/** Pins the box to one step of the size ladder (16px default, 14px
	 *  compact). Omitted, it follows the surrounding SizeProvider. */
	size?: SizeVariant;
}
