// Ported from mickadesign/fluid-functionalism tests/standard-hover.test.mjs @ 6c7bfa59
/**
 * Standard hover's install path: every item that pulls in fluid hover has a
 * twin under r/standard/ whose dependency chain ends at standard hover's
 * hook, and the site's install URLs and prompts point there when the Hover
 * setting is Standard.
 *
 * Svelte: dependency URLs are relative (`./x.json`, `../x.json`), so "points at a standard twin"
 * is checked by resolving each URL against the payload's own path. Only the Base UI flavor exists,
 * so there is no `standard/radix/`.
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { fluidHoverClosure } from '../scripts/registry-urls.mjs';
import {
	FLUID_HOVER_SLUGS,
	buildInstallPrompt,
	installUrl,
} from '../src/lib/docs/install-prompt.js';

// Svelte: the site's address is read when the prompt is copied (the site is prerendered).
const SITE = 'https://x.dev';

const ROOT = process.cwd();
const OUT = join(ROOT, 'static/r');
const manifest = JSON.parse(readFileSync(join(ROOT, 'registry.json'), 'utf-8'));
const closure = fluidHoverClosure(manifest.items);
const read = (rel: string) => JSON.parse(readFileSync(join(OUT, rel), 'utf-8'));

beforeAll(() => {
	// Svelte: static/r is built, not committed (upstream commits public/r).
	execSync('pnpm registry:build', { cwd: ROOT, stdio: 'ignore' });
}, 60_000);

describe('fluid hover closure', () => {
	it('the hand-maintained list matches the closure derived from registry.json', () => {
		// The client-side install URL reads the list; a component that starts
		// using fluid hover must be added, or standard installs pull the glide.
		expect([...FLUID_HOVER_SLUGS].sort()).toEqual([...closure].sort());
	});

	// DIVERGENCE: upstream's standardHoverUrl rewrites absolute dependency URLs. Ours are relative
	// (`./x.json`), and postbuild-registry.mjs points them at the twins in place; the
	// 'r/standard/ output' tests below check the result.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('rewrites only closure items, keeping the flavour path', () => {});
});

describe('r/standard/ output', () => {
	// Svelte: the standard hover item is renamed after the build, so its index entry must follow.
	it('points every index entry at a file that exists', () => {
		const index = read('index.json') as Array<{ name: string; relativeUrl?: string }>;
		const broken = index
			.filter((entry) => entry.relativeUrl && !existsSync(join(OUT, entry.relativeUrl)))
			.map((entry) => `${entry.name} -> ${entry.relativeUrl}`);
		expect(broken).toEqual([]);
	});

	it('every closure item has its standard twins, flavours included', () => {
		const flavored = new Set(
			manifest.items
				.map((item: { name: string }) => item.name)
				.filter((name: string) => name.endsWith('-base'))
				.map((name: string) => name.replace(/-base$/, '')),
		);
		for (const slug of closure) {
			expect(existsSync(join(OUT, 'standard', `${slug}.json`)), `standard/${slug}.json`).toBe(true);
			if (flavored.has(slug)) {
				// oxlint-disable-next-line vitest/no-conditional-expect -- as upstream
				expect(
					existsSync(join(OUT, 'standard', 'base', `${slug}.json`)),
					`standard/base/${slug}.json`,
				).toBe(true);
			}
		}
	});

	it('no standard payload depends on a fluid hover payload', () => {
		function* walk(dir: string, prefix: string): Generator<string> {
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				if (entry.isDirectory()) yield* walk(join(dir, entry.name), `${prefix}${entry.name}/`);
				else yield `${prefix}${entry.name}`;
			}
		}
		for (const rel of walk(join(OUT, 'standard'), 'standard/')) {
			for (const dep of read(rel).registryDependencies ?? []) {
				if (!dep.endsWith('.json')) continue;
				const target = posix.normalize(posix.join(posix.dirname(rel), dep));
				const name = target
					.split('/')
					.pop()!
					.replace(/\.json$/, '');
				expect(existsSync(join(OUT, target)), `${rel} → ${dep}`).toBe(true);
				// oxlint-disable-next-line vitest/no-conditional-expect -- as upstream
				if (closure.has(name)) expect(target.startsWith('standard/'), `${rel} → ${dep}`).toBe(true);
			}
		}
	});

	it("standard hover installs at fluid hover's paths, without motion", () => {
		const standard = read('standard/use-fluid-hover.json');
		const fluid = read('use-fluid-hover.json');
		expect(standard.name).toBe('use-fluid-hover');
		expect(standard.dependencies ?? []).not.toContain('motion');
		const target = (f: { target: string; type: string }) => [f.target, f.type];
		expect(standard.files.map(target)).toEqual(fluid.files.map(target));
		for (const file of standard.files) expect(file.content).not.toMatch(/from '(#lib\/)?motion/);
	});

	it('standard hover exports everything the components import from fluid hover', () => {
		const sources = (readdirSync(join(ROOT, 'registry'), { recursive: true }) as string[])
			.filter((f) => /\.(svelte|ts)$/.test(f) && !f.startsWith('standard'))
			.map((f) => readFileSync(join(ROOT, 'registry', f), 'utf-8'));
		const wanted = { hook: new Set<string>(), highlight: new Set<string>() };
		const IMPORT =
			/import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'#lib\/(hooks\/use-fluid-hover\.svelte\.js|components\/ui\/fluid-hover-highlight\/index\.js)'/g;
		for (const src of sources) {
			for (const m of src.matchAll(IMPORT)) {
				const into = m[2].startsWith('hooks') ? wanted.hook : wanted.highlight;
				for (const name of m[1].split(',')) {
					const clean = name
						.replace(/\btype\b/, '')
						.trim()
						.split(/\s+as\s+/)[0];
					if (clean) into.add(clean);
				}
			}
		}
		const hook = readFileSync(
			join(ROOT, 'registry/standard/hooks/use-fluid-hover.svelte.ts'),
			'utf-8',
		);
		const highlightIndex = readFileSync(
			join(ROOT, 'registry/standard/fluid-hover-highlight/index.ts'),
			'utf-8',
		);
		const exported = (src: string, name: string) =>
			new RegExp(`export (?:function|const|interface|type) ${name}\\b`).test(src);
		const reexported = (src: string, name: string) =>
			new RegExp(`export\\s*\\{[^}]*\\b(?:default as )?${name}\\b[^}]*\\}`).test(src);
		expect(wanted.hook.size).toBeGreaterThan(0);
		expect(wanted.highlight.size).toBeGreaterThan(0);
		for (const name of wanted.hook) expect(exported(hook, name), `hook: ${name}`).toBe(true);
		for (const name of wanted.highlight) {
			expect(reexported(highlightIndex, name), `highlight: ${name}`).toBe(true);
		}
	});
});

describe('install URLs and prompts', () => {
	// Svelte: one flavor, so there is no base argument and no Radix sentence.
	it('standard hover points closure items at r/standard/', () => {
		expect(installUrl(SITE, 'dropdown', 'standard')).toBe(`${SITE}/r/standard/dropdown.json`);
		expect(installUrl(SITE, 'button', 'standard')).toBe(`${SITE}/r/button.json`);
		expect(installUrl(SITE, 'dropdown')).toBe(`${SITE}/r/dropdown.json`);
	});

	it('the Copy prompt installs the standard twin and names the fluid one', () => {
		const prompt = buildInstallPrompt({ slug: 'dropdown', site: SITE, hover: 'standard' });
		expect(prompt).toContain(
			`npx shadcn-svelte@latest add ${SITE}/r/standard/dropdown.json --overwrite`,
		);
		expect(prompt).toContain(`Same API with fluid hover: ${SITE}/r/dropdown.json.`);
		expect(buildInstallPrompt({ slug: 'dropdown', site: SITE })).not.toContain('standard');
	});
});
