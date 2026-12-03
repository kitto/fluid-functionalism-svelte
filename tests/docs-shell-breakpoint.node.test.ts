// Svelte: no upstream case. The docs shell's menu state follows a MediaQuery, while its layout
// follows Tailwind's `lg:` classes, so the two have to switch at the same width.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');

describe('docs shell breakpoint', () => {
	it("matches Tailwind's lg breakpoint", () => {
		const theme = read('node_modules/tailwindcss/theme.css');
		const site = read('src/app.css');
		const lg = (site.match(/--breakpoint-lg:\s*([^;]+);/) ??
			theme.match(/--breakpoint-lg:\s*([^;]+);/))?.[1];
		expect(lg).toBeDefined();
		const query = read('src/lib/docs/docs-shell.svelte').match(/new MediaQuery\('([^']+)'\)/)?.[1];
		expect(query).toBe(`min-width: ${lg!.trim()}`);
	});
});
