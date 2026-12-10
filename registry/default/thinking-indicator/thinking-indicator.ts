// Ported from mickadesign/fluid-functionalism registry/default/thinking-indicator.tsx @ d26eb157
// Svelte: the component is `thinking-indicator.svelte`; this file keeps the glyph paths, the
// words and the props type.
import type { HTMLAttributes } from 'svelte/elements';
import type { SizeVariant } from '#lib/size-context/index.js';

// The glyph is one path morphing circle → infinity → circle → infinity →
// circle. All 3 shapes share the same commands (a move, 4 curves, a close),
// so the morph interpolates point for point. circleA and circleB trace the
// same circle in opposite directions: each pass through the infinity sign
// keeps flowing the same way instead of unwinding.
export const circleA =
	'M 12 8 C 14.21 8 16 9.79 16 12 C 16 14.21 14.21 16 12 16 C 9.79 16 8 14.21 8 12 C 8 9.79 9.79 8 12 8 Z';

export const infinity =
	'M 12 12 C 14 8.5 19 8.5 19 12 C 19 15.5 14 15.5 12 12 C 10 8.5 5 8.5 5 12 C 5 15.5 10 15.5 12 12 Z';

export const circleB =
	'M 12 16 C 14.21 16 16 14.21 16 12 C 16 9.79 14.21 8 12 8 C 9.79 8 8 9.79 8 12 C 8 14.21 9.79 16 12 16 Z';

// The label moves to the next word every 4000ms.
export const words = ['Thinking', 'Moonwalking', 'Planning', 'Refining'];

export interface ThinkingIndicatorProps extends HTMLAttributes<HTMLDivElement> {
	/** Show the morphing circle⇄infinity glyph before the label. Set to `false`
	 *  for a text-only indicator (e.g. inline before a streamed reply). */
	showIcon?: boolean;
	/** Step on the size ladder. Wins over the surrounding SizeProvider. */
	size?: SizeVariant;
	ref?: HTMLDivElement | null;
}
