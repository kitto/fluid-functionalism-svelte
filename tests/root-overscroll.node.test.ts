// Ported from mickadesign/fluid-functionalism tests/root-overscroll.test.mjs @ d26eb157
// Svelte: the site stylesheet is src/app.css, and the root layout is src/routes/+layout.svelte
// with the document shell in src/app.html.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Safari (WebKit) stops a mouse wheel from scrolling the page at all when
// the root carries an overscroll-behavior other than auto (none or contain),
// so neither html nor body may set one.
describe('root overscroll', () => {
	it('globals.css sets no overscroll-behavior on html or body', () => {
		const css = readFileSync(join(process.cwd(), 'src/app.css'), 'utf8').replace(
			/\/\*[\s\S]*?\*\//g,
			'',
		);
		const rootRules = [...css.matchAll(/(^|\})\s*([^{}]*\b(?:html|body)\b[^{}]*)\{([^{}]*)\}/g)];
		for (const [, , selector, body] of rootRules) {
			expect(body, `overscroll-behavior on "${selector.trim()}"`).not.toMatch(
				/overscroll-behavior/,
			);
		}
	});

	it("the root layout doesn't add it as a utility either", () => {
		for (const file of ['src/routes/+layout.svelte', 'src/app.html']) {
			const layout = readFileSync(join(process.cwd(), file), 'utf8');
			expect(layout, `${file}`).not.toMatch(/overscroll-(?:y-|x-)?(?:none|contain)/);
		}
	});
});
