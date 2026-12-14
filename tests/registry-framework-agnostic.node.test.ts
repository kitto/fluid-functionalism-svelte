// Ported from mickadesign/fluid-functionalism tests/registry-framework-agnostic.test.mjs @ d26eb157
/**
 * Installed components run in any React app (Vite, Remix, Astro...), not just
 * Next.js, so nothing under registry/ may import from "next". Links are plain
 * <a> elements.
 *
 * Svelte: the framework upstream guards against is Next.js; ours is SvelteKit. Installed components
 * run in any Svelte 5 app, so nothing under registry/ may import from `$app/*` or `@sveltejs/kit`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Svelte: vitest serves test files over http, so the root comes from the working directory.
const ROOT = process.cwd();

function sourceFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return sourceFiles(path);
		return /\.(svelte|ts)$/.test(entry.name) ? [path] : [];
	});
}

const KIT_IMPORT =
	/from\s+["'](\$app\/[^"']*|@sveltejs\/kit(\/[^"']*)?)["']|import\(\s*["'](\$app\/[^"']*|@sveltejs\/kit(\/[^"']*)?)["']\s*\)/;

describe('registry is framework-agnostic', () => {
	it('no registry file imports from SvelteKit', () => {
		const offenders = sourceFiles(join(ROOT, 'registry'))
			.filter((file) => KIT_IMPORT.test(readFileSync(file, 'utf8')))
			.map((file) => relative(ROOT, file));
		expect(offenders).toEqual([]);
	});
});
