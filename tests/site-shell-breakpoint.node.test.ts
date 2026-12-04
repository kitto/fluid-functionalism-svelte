// Svelte: no upstream case. The site shell switches rail ↔ sheet through SidebarProvider's
// mobileBreakpoint (px), while its triggers follow Tailwind's `xl:` classes, so the two have to
// switch at the same width (upstream's sidebar-layout.tsx: "the breakpoint is 1280").
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');

describe('site shell breakpoint', () => {
	it("matches Tailwind's xl breakpoint", () => {
		const theme = read('node_modules/tailwindcss/theme.css');
		const site = read('src/app.css');
		const xl = (site.match(/--breakpoint-xl:\s*([^;]+);/) ??
			theme.match(/--breakpoint-xl:\s*([^;]+);/))?.[1]?.trim();
		expect(xl).toBeDefined();
		const px = xl!.endsWith('rem') ? parseFloat(xl!) * 16 : parseFloat(xl!);
		const breakpoint = read('src/lib/site/sidebar-layout.svelte').match(
			/mobileBreakpoint=\{(\d+)\}/,
		)?.[1];
		expect(Number(breakpoint)).toBe(px);
	});
});
