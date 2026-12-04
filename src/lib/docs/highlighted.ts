// Ours: hands the docs layout's build-time colors (highlight.server.ts) to every
// ComponentPreview on the page, keyed by the sample's trimmed text.
import { getContext, setContext } from 'svelte';

/** A sample Shiki colored, as data: HighlightedCode draws it as markup. */
export interface HighlightedCode {
	/** The <pre>'s style: both themes' foreground and background. */
	style: string;
	/** Each distinct token style once (`--shiki-dark:…;--shiki-light:…`). */
	styles: string[];
	/** Per line, its tokens as [text, index into styles]. */
	lines: [string, number][][];
}

const KEY = Symbol('highlighted');

type Highlighted = () => Record<string, HighlightedCode> | undefined;

export function setHighlighted(highlighted: Highlighted) {
	setContext(KEY, highlighted);
}

/** The colors for a sample, or undefined when the page has none for it (a sample
 *  built at runtime, or a preview outside the docs). */
export function useHighlighted(): (code: string | undefined) => HighlightedCode | undefined {
	const highlighted = getContext<Highlighted | undefined>(KEY);
	return (code) => (code === undefined ? undefined : highlighted?.()?.[code.trim()]);
}
