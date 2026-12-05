// Ported from mickadesign/fluid-functionalism registry/base/switch.tsx @ 033f95e7
// Svelte: the component is `switch.svelte`; this file keeps the props type.
import type { Transition } from 'motion';
import type { HTMLAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

export interface SwitchProps extends HTMLAttributes<HTMLDivElement> {
	label: string;
	checked: boolean;
	/** Called by a click, the keyboard, or a drag released past the
	 *  midpoint. Update `checked` here. */
	onToggle: () => void;
	disabled?: boolean;
	/** Overrides the thumb's spring (spring.moderate by default). */
	thumbTransition?: Transition;
	/** Pins the switch to one step of the size ladder.
	 *  Omitted, it follows the surrounding SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}
