// Ported from mickadesign/fluid-functionalism registry/default/lib/utils.ts @ 6c7bfa59
import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The type-scale role utilities (see /docs/typography) are font sizes, but
// tailwind-merge can't know that for custom classes — by default anything
// text-<word> it doesn't recognize is treated as a text *color*, so
// cn("text-body", "text-muted-foreground") would silently drop the size.
const twMerge = extendTailwindMerge({
	extend: {
		classGroups: {
			'font-size': [
				// <generated:type-scale>
				'text-display',
				'text-title',
				'text-subtitle',
				'text-body',
				'text-caption',
				'text-micro',
				'text-site-display',
				'text-site-title',
				'text-site-subtitle',
				'text-site-body',
				'text-site-caption',
				'text-site-micro',
				// </generated:type-scale>
			],
		},
	},
});

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

// Svelte: shadcn-svelte's stock components import these types from the same `utils` file this
// item overwrites, so they are kept here (see DIVERGENCES.md).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, 'child'> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, 'children'> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };
