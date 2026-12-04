// @vitest-environment node
// Ours: the docs' code samples are colored at build time, in the docs layout's server load
// (upstream colors them in the browser, in a worker). The prerendered pages carry the tokens,
// and HighlightedCode draws them as markup.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { load } from '../src/routes/docs/+layout.server.js';
import HighlightedCode from '../src/lib/docs/highlighted-code.svelte';
import type { HighlightedCode as Colors } from '../src/lib/docs/highlighted.js';

const DOCS = join(import.meta.dirname, '../src/routes/docs');
const pages = readdirSync(DOCS, { withFileTypes: true })
	.filter((d) => d.isDirectory() && existsSync(join(DOCS, d.name, 'code.ts')))
	.map((d) => d.name);

async function highlighted(slug: string) {
	const data = (await load({ route: { id: `/docs/${slug}` } } as never)) as {
		highlighted: Record<string, Colors>;
	};
	return data.highlighted;
}

const tokens = (colors: Colors) => colors.lines.flat().map(([text]) => text.trim());

/** Every `code={NAME}` a page's Svelte files pass a ComponentPreview. */
function previewSamples(slug: string): string[] {
	const dir = join(DOCS, slug);
	const names = new Set<string>();
	for (const file of readdirSync(dir).filter((f) => f.endsWith('.svelte'))) {
		const src = readFileSync(join(dir, file), 'utf8');
		for (const m of src.matchAll(/<ComponentPreview[^>]*?\scode=\{(\w+)\}/g)) names.add(m[1]);
	}
	return [...names];
}

const unescape = (html: string) =>
	html
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<[^>]+>/g, '')
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replaceAll('&quot;', '"')
		.replaceAll('&#39;', "'")
		.replaceAll('&amp;', '&');

describe('docs code highlighting', () => {
	it('finds the pages with samples', () => {
		expect(pages).toContain('card');
		expect(pages.length).toBeGreaterThan(15);
	});

	it.each(pages)('colors every sample the %s page previews', async (slug) => {
		const mod = (await import(`../src/routes/docs/${slug}/code.ts`)) as Record<string, unknown>;
		const map = await highlighted(slug);
		const used = previewSamples(slug);
		for (const name of used) {
			const code = mod[name];
			expect(typeof code, `${slug} ${name}`).toBe('string');
			const colors = map[(code as string).trim()];
			expect(colors, `${slug} ${name}`).toBeDefined();
			// Nothing lost: the tokens spell the sample.
			expect(colors.lines.map((line) => line.map(([text]) => text).join('')).join('\n')).toBe(
				(code as string).trim(),
			);
			// Both themes on every token, picked by light-dark() in app.css.
			for (const style of colors.styles)
				expect(style).toMatch(/--shiki-dark:#\w+;--shiki-light:#\w+/);
			expect(colors.style).toContain('--shiki-light-bg:');
		}
	});

	it('colors the Svelte samples as Svelte', async () => {
		const { basicCode } = await import('../src/routes/docs/card/code.ts');
		const colors = (await highlighted('card'))[basicCode.trim()];
		// The tag name and the keyword get their own tokens, as in an editor.
		expect(tokens(colors)).toContain('CardGroup');
		expect(tokens(colors)).toContain('import');
	});

	it('colors the TypeScript-only samples as TypeScript', async () => {
		const { COST_CODE } = await import('../src/routes/docs/fluid-hover/code.ts');
		const colors = (await highlighted('fluid-hover'))[COST_CODE.trim()];
		expect(tokens(colors)).toContain('const');
	});

	it('colors the CodeBlock sample as TSX and leaves the build output plain', async () => {
		const { SAMPLE, OUTPUT } = await import('../src/routes/docs/code-block/code.ts');
		const map = await highlighted('code-block');
		expect(tokens(map[SAMPLE.trim()])).toContain('function');
		expect(map[OUTPUT.trim()]).toBeUndefined();
	});

	it('has nothing for a page without samples', async () => {
		expect(await load({ route: { id: '/docs' } } as never)).toEqual({ highlighted: {} });
	});

	it("draws the tokens as Shiki's markup, keeping the code's whitespace", async () => {
		const { basicCode } = await import('../src/routes/docs/card/code.ts');
		const colors = (await highlighted('card'))[basicCode.trim()];
		const { body } = render(HighlightedCode, { props: { code: colors } });
		const markup = body.replace(/<!--[\s\S]*?-->/g, '');
		expect(markup).toMatch(
			/^<pre class="shiki shiki-themes github-dark github-light" style="--shiki-dark:[^"]*"><code><span class="line"><span style="--shiki-dark:#\w+;--shiki-light:#\w+">/,
		);
		expect(unescape(body)).toBe(basicCode.trim());
	});
});
