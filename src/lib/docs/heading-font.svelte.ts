// Ported from mickadesign/fluid-functionalism lib/docs/heading-font.tsx @ d26eb157 (context, labels)
// Svelte: the provider, the shortcut and the weight select are components beside this file
// (heading-font-provider.svelte, heading-font-shortcut.svelte, heading-weight-select.svelte).
import { getContext, setContext } from 'svelte';
import type { HeadingFont } from './site-settings.js';
import type { GoogleFont } from './google-fonts.js';

/** The built-in choices. "custom" reads as the picked family's name. */
const BUILT_IN_LABELS = {
	inter: 'Inter',
	'geist-serif': 'Geist Serif',
} as const satisfies Partial<Record<HeadingFont, string>>;

export function headingFontLabel(font: HeadingFont, custom: GoogleFont | null): string {
	return font === 'custom' ? (custom?.n ?? 'Custom') : BUILT_IN_LABELS[font];
}

export interface HeadingFontContextValue {
	font: HeadingFont;
	/** The Google Fonts family behind "custom", once one was picked. */
	custom: GoogleFont | null;
	/** The choices on offer: "custom" only once a family was picked. */
	fonts: readonly HeadingFont[];
	/** Switches the heading font. "custom" with no family yet opens the picker. */
	setFont: (font: HeadingFont) => void;
	/** Opens the Google Fonts picker. */
	browse: () => void;
	/** The weight every heading takes in the custom family; `null` is Auto,
	 *  the role weights (550, display 700). */
	weight: number | null;
	setWeight: (weight: number | null) => void;
	/** Svelte-only: puts back a saved custom family and weight once the page is up
	 *  (the site is prerendered; upstream's root layout reads them on the server). */
	restore: (font: HeadingFont, custom: GoogleFont | null, weight: number | null) => void;
}

const HeadingFontContext = Symbol('HeadingFontContext');

export function setHeadingFontContext(value: HeadingFontContextValue) {
	setContext(HeadingFontContext, value);
}

/** A live view of the heading font. */
export function useHeadingFont(): HeadingFontContextValue {
	const ctx = getContext<HeadingFontContextValue | undefined>(HeadingFontContext);
	if (!ctx) throw new Error('useHeadingFont must be used inside HeadingFontProvider');
	return ctx;
}
