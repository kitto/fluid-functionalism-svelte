// Ported from mickadesign/fluid-functionalism tests/key-cap.test.mjs @ d26eb157
/**
 * A keystroke looks the same everywhere on the site and in the registry:
 * KeyCap (registry/default/lib/key-cap), a filled cap with no outline.
 * It is the only file that draws a <kbd>, so no page or component can grow a
 * second look.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const DIRS = ['src', 'registry'];
// Svelte: KeyCap's classes live in key-cap.ts and its markup in key-cap.svelte.
const KEY_CAP = 'registry/default/lib/key-cap/';
// The prompt entries name `<kbd>` in prose (the craft upstream's skips too); shadcn's own
// files are not in this port.
const SKIP = [KEY_CAP, 'src/lib/docs/prompt-entries.ts'];

function sourceFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return sourceFiles(path);
		return /\.(svelte|ts)$/.test(entry.name) ? [path] : [];
	});
}

describe('KeyCap', () => {
	const source = ['key-cap.ts', 'key-cap.svelte']
		.map((file) => readFileSync(join(ROOT, KEY_CAP, file), 'utf-8'))
		.join('\n');

	it('is a filled cap with no outline', () => {
		expect(source).toContain('bg-foreground/[0.08]');
		expect(source).toContain('bg-background/15');
		expect(source).not.toMatch(/\bborder\b/);
	});
});

describe('one key cap', () => {
	const raw = DIRS.flatMap((dir) => sourceFiles(join(ROOT, dir)))
		.map((path) => relative(ROOT, path))
		.filter((path) => !SKIP.some((skip) => path.startsWith(skip)))
		.flatMap((path) =>
			readFileSync(join(ROOT, path), 'utf-8')
				.split('\n')
				.flatMap((line, i) => (line.includes('<kbd') ? [`${path}:${i + 1}`] : [])),
		);

	it('no file draws its own <kbd>', () => {
		expect(raw).toEqual([]);
	});
});
