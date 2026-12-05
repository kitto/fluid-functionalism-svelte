// Ours: the doc pages' Copy prompt (src/lib/docs/install-prompt.ts, prompt-entries.ts), in the
// spirit of upstream's tests/docs-snippets.test.mjs: every page has a brief, and the imports in
// its usage are paths an install writes. Also the install command the brief carries, which the
// removed InstallCommand's test covered.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROMPT_ENTRIES } from '../src/lib/docs/prompt-entries.js';
import {
	DUAL_FLAVOR_SLUGS,
	buildInstallPrompt,
	installCommand,
} from '../src/lib/docs/install-prompt.js';

const registry = JSON.parse(readFileSync('registry.json', 'utf8')) as {
	items: { name: string; files?: { target?: string; type: string }[] }[];
};
const pages = readdirSync('src/routes/docs', { withFileTypes: true })
	.filter((d) => d.isDirectory())
	.map((d) => d.name)
	// The skill page installs the agent skill, not a registry item.
	.filter((slug) => slug !== 'skill');

/** Where shadcn-svelte writes each file type, as `$lib` import paths. */
const ROOTS: Record<string, string> = {
	'registry:ui': '$lib/components/ui/',
	'registry:component': '$lib/components/',
	'registry:hook': '$lib/hooks/',
	'registry:lib': '$lib/',
};
const installed = new Set<string>();
for (const item of registry.items)
	for (const file of item.files ?? []) {
		if (!file.target || !ROOTS[file.type]) continue;
		// A fluid-hover-highlight file ships with the hook item but is a ui file.
		const path = (ROOTS[file.type] + file.target).replace(/\.(ts|js)$/, '');
		installed.add(path);
		installed.add(path.replace(/\/index$/, ''));
	}

describe('install prompt', () => {
	it('has a brief for every doc page', () => {
		expect(pages.filter((slug) => !PROMPT_ENTRIES[slug])).toEqual([]);
	});

	it.each(Object.entries(PROMPT_ENTRIES))('%s imports only installed paths', (_, entry) => {
		const imports = [...(entry.usage ?? '').matchAll(/from '(\$lib\/[^']+)'/g)].map((m) => m[1]);
		expect(imports.filter((path) => !installed.has(path))).toEqual([]);
	});

	it('names the two-flavor items registry.json has', () => {
		const base = registry.items
			.filter((i) => i.name.endsWith('-base'))
			.map((i) => i.name.slice(0, -'-base'.length));
		expect([...DUAL_FLAVOR_SLUGS].sort()).toEqual(base.sort());
	});

	it('adds one item', () => {
		expect(installCommand('https://x.dev', 'springs')).toBe(
			'npx shadcn-svelte@latest add https://x.dev/r/springs.json',
		);
	});

	it('adds several items in one command', () => {
		expect(installCommand('https://x.dev', ['springs', 'motion'])).toBe(
			'npx shadcn-svelte@latest add https://x.dev/r/springs.json https://x.dev/r/motion.json',
		);
	});

	it('briefs a component with its command, usage, props and docs', () => {
		const prompt = buildInstallPrompt({ slug: 'button', site: 'https://x.dev' });
		expect(prompt).toMatch(/^Add the Button component from .+ to my SvelteKit app\.\n/);
		expect(prompt).toContain(
			'npx shadcn-svelte@latest add https://x.dev/r/button.json --overwrite',
		);
		expect(prompt).toContain("import { Button } from '$lib/components/ui/button';");
		expect(prompt).toContain('\nProps:\n- variant:');
		expect(prompt).toContain('Docs: https://x.dev/docs/button');
		expect(prompt).toContain('npx skills add kitto/fluid-functionalism-svelte');
		expect(prompt).not.toMatch(/—/);
	});

	it('briefs a system with the items it installs', () => {
		const prompt = buildInstallPrompt({
			slug: 'motion',
			installSlug: ['springs', 'motion'],
			site: 'https://x.dev',
		});
		expect(prompt).toMatch(/^Add the Motion system from /);
		expect(prompt).toContain(
			'add https://x.dev/r/springs.json https://x.dev/r/motion.json --overwrite',
		);
	});
});
