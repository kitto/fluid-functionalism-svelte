// Ported from mickadesign/fluid-functionalism tests/reveal.test.ts @ 033f95e7
/**
 * The reveal CSS has one source (lib/reveal/presets.ts plus the rule list in
 * scripts/generate-reveal.mjs) and 2 generated copies: the marked block in
 * app/globals.css and the `reveal` item in registry.json. This fails when a
 * copy is stale.
 *
 * Svelte: the copies are the marked block in src/app.css and the `reveal` item in registry.json.
 */
import { describe, expect, it } from 'vitest';
import { generate } from '../scripts/generate-reveal.mjs';

describe('reveal CSS generation', () => {
	it('globals.css and registry.json are up to date', async () => {
		const files = await generate();
		const stale = Object.entries(files)
			.filter(([, [before, after]]) => before !== after)
			.map(([path]) => path);
		expect(stale, 'run `node scripts/generate-reveal.mjs`').toEqual([]);
	});
});
