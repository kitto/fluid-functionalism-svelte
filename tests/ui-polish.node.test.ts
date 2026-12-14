// Ported from mickadesign/fluid-functionalism tests/ui-polish.test.tsx @ d26eb157 ("registry source")
/**
 * UI polish guards (the emil-ui-polish audit, 2026-11-02):
 * - no `transition-all` in the registry, and portalled or fixed layers read
 *   the --z-* stacking scale instead of a bare z-40 / z-50.
 *
 * Svelte: upstream's file mixes these source guards with component tests. The guards read files,
 * so they live here and run in node; the component tests are in ui-polish.test.ts.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Svelte: the Radix flavor is not ported.
const flavorDirs = ['registry/base', 'registry/default', 'registry/blocks'];
const sourceFiles = flavorDirs.flatMap((dir) => {
	try {
		return readdirSync(dir, { recursive: true, encoding: 'utf8' })
			.filter((f) => f.endsWith('.svelte') || f.endsWith('.ts'))
			.map((f) => join(dir, f));
	} catch {
		return []; // a flavor folder with nothing ported yet
	}
});

describe('registry source', () => {
	it('never transitions `all`', () => {
		const offenders = sourceFiles.filter((f) =>
			// Comments may name it; class strings may not.
			readFileSync(f, 'utf8')
				.split('\n')
				.some((line) => /transition-all\b/.test(line) && !line.trim().startsWith('//')),
		);
		expect(offenders).toEqual([]);
	});

	it('puts portalled and fixed layers on the --z-* scale', () => {
		// Bare z-40 / z-50 were the shared "popup" values; inside a component
		// plain z-10 / z-20 still order rows over their fill. The sidebar's peek
		// strip and card stack inside the shell's own context (the shell sits on
		// --z-sticky), so their values never meet a page layer.
		// Svelte: sidebar-core.tsx is the folder registry/default/sidebar-core/.
		const local = ['registry/default/sidebar-core/'];
		const offenders = sourceFiles
			.filter((f) => !local.some((l) => f.startsWith(l)))
			.filter((f) => /["`\s]z-(40|50)["`\s]/.test(readFileSync(f, 'utf8')));
		expect(offenders).toEqual([]);
	});

	it('defines the scale in globals.css in the order the components assume', () => {
		// Svelte: upstream's app/globals.css is src/app.css.
		const css = readFileSync('src/app.css', 'utf8');
		const step = (name: string) => Number(css.match(new RegExp(`--z-${name}:\\s*(\\d+)`))?.[1]);
		expect(step('sticky')).toBeLessThan(step('overlay'));
		expect(step('overlay')).toBeLessThan(step('modal'));
		expect(step('modal')).toBeLessThan(step('popover'));
		expect(step('popover')).toBeLessThan(step('tooltip'));
	});
});
