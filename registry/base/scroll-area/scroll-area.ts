// Ported from mickadesign/fluid-functionalism registry/base/scroll-area.tsx @ 033f95e7
// Svelte: one component per file in this folder; this file keeps the types and the touch context.
import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

// On touch-primary devices the Base UI machinery is skipped entirely in
// favour of native overflow scrolling (better physics, momentum,
// rubber-banding); the context lets the exported ScrollBar no-op there.
const ScrollAreaContext = Symbol('ScrollAreaContext');
export const setScrollAreaContext = (isTouch: () => boolean) =>
	setContext(ScrollAreaContext, isTouch);
export const useScrollAreaTouch = (): (() => boolean) =>
	getContext<(() => boolean) | undefined>(ScrollAreaContext) ?? (() => false);

export type Orientation = 'vertical' | 'horizontal' | 'both';

export interface ScrollAreaProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	viewportClassName?: string;
	/** Which axes get scrollbars. Defaults to `"vertical"`. */
	orientation?: Orientation;
	children?: Snippet;
	ref?: HTMLDivElement | null;
}

export interface ScrollBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
	orientation?: 'vertical' | 'horizontal';
}
