// Ported from mickadesign/fluid-functionalism lib/docs/highlight.ts @ 033f95e7 (highlight)
// Svelte: runs at build time, from the docs layout's server load, and never in the browser
// (a .server module, which SvelteKit keeps out of client code). It returns the tokens as data
// rather than an HTML string, and HighlightedCode draws them as markup, so no {@html} renders
// on the page. The samples are Svelte, so each takes a language: Svelte unless its code.ts
// names another in `langs`. highlightDiff waits for the changelog's migration diffs.
import { createHighlighter, type BundledLanguage, type Highlighter } from 'shiki/bundle/web';
import type { HighlightedCode } from './highlighted.js';

/** A sample's language, or "text" to leave it uncolored (command output). */
export type SampleLang = BundledLanguage | 'text';

let highlighter: Highlighter | null = null;
let loading: Promise<Highlighter> | null = null;

async function getHighlighter(): Promise<Highlighter> {
	if (highlighter) return highlighter;
	if (!loading) {
		loading = createHighlighter({
			themes: ['github-dark', 'github-light'],
			langs: ['svelte', 'typescript', 'tsx', 'css'],
		}).then((h) => {
			highlighter = h;
			return h;
		});
	}
	return loading;
}

export async function highlight(
	code: string,
	lang: BundledLanguage = 'tsx',
): Promise<HighlightedCode> {
	const h = await getHighlighter();
	const { tokens, rootStyle } = h.codeToTokens(code.trim(), {
		lang,
		themes: { dark: 'github-dark', light: 'github-light' },
		defaultColor: false,
	});
	const styles: string[] = [];
	const index = new Map<string, number>();
	const lines = tokens.map((line) => {
		const out: [string, number][] = [];
		for (const token of line) {
			const style = Object.entries(token.htmlStyle ?? {})
				.map(([key, value]) => `${key}:${value}`)
				.join(';');
			let i = index.get(style);
			if (i === undefined) {
				i = styles.push(style) - 1;
				index.set(style, i);
			}
			// One span for a run of the same color, as Shiki's own HTML merges whitespace.
			const last = out.at(-1);
			if (last && last[1] === i) last[0] += token.content;
			else out.push([token.content, i]);
		}
		return out;
	});
	return { style: rootStyle || '', styles, lines };
}

/** Every sample a docs page's code.ts exports, colored and keyed by its trimmed text,
 *  which is how ComponentPreview finds the colors for the `code` it's given. */
export async function highlightSamples(
	samples: Record<string, unknown>,
): Promise<Record<string, HighlightedCode>> {
	const langs = (samples.langs ?? {}) as Record<string, SampleLang>;
	const out: Record<string, HighlightedCode> = {};
	for (const [name, code] of Object.entries(samples)) {
		if (typeof code !== 'string') continue;
		const lang = langs[name] ?? 'svelte';
		if (lang === 'text') continue;
		out[code.trim()] = await highlight(code, lang);
	}
	return out;
}
