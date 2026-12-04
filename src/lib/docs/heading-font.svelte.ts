// Ported from mickadesign/fluid-functionalism lib/docs/heading-font.tsx @ 6c7bfa59 (context, labels)
// Svelte: the Google Fonts picker ("Browse Google Fonts…", the custom family and its weight)
// waits for CommandMenu, which it is built on. Until then the fonts are Inter and Geist Serif.
import { getContext, setContext } from 'svelte';
import type { HeadingFont } from './site-settings.js';

/** The built-in choices. "custom" reads as the picked family's name. */
const BUILT_IN_LABELS = {
	inter: 'Inter',
	'geist-serif': 'Geist Serif',
} as const satisfies Partial<Record<HeadingFont, string>>;

export function headingFontLabel(font: HeadingFont, custom: { n: string } | null): string {
	return font === 'custom' ? (custom?.n ?? 'Custom') : BUILT_IN_LABELS[font];
}

interface HeadingFontContextValue {
	font: HeadingFont;
	/** The choices on offer: "custom" only once a family was picked. */
	fonts: readonly HeadingFont[];
	/** Switches the heading font. */
	setFont: (font: HeadingFont) => void;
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
