// Ported from mickadesign/fluid-functionalism tests/starter.test.mjs @ d26eb157, with the starter
// parts of tests/install-prompt.test.ts and tests/accent.test.ts
// Starter guards: the settings slug round-trips for every combination, the
// item lists every component once (one icon set), and the generated files compile.
// Svelte: one primitive flavor (Base UI, served under plain names), so the flavor cases
// become "no -base or -standard name"; dependency URLs are relative (see install.ts). The
// compile check runs the Svelte compiler on each generated .svelte file (upstream typechecks
// its .tsx); `node scripts/install-test.mjs --starter <slug>` installs, type-checks and
// builds a whole starter app.
import { readFileSync } from 'node:fs';
import { compile } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';
import { SETTING_VALUES } from '../src/lib/docs/site-settings.js';
import {
	DEFAULT_SLUG,
	STARTER_DEFAULTS,
	parseStarterSlug,
	starterSlug,
	type StarterSettings,
} from '../src/lib/starter/settings.js';
import {
	buildSetupItem,
	buildStarterItem,
	setupFiles,
	starterFiles,
	starterRegistryDeps,
	type StarterFile,
} from '../src/lib/starter/install.js';
import { buildStarterPrompt, starterCommand } from '../src/lib/docs/install-prompt.js';
import { fluidHoverClosure } from '../scripts/registry-urls.mjs';

const SITE = 'https://ff.example';
const manifest = JSON.parse(readFileSync('registry.json', 'utf8')) as {
	items: { name: string; type: string; files: { path: string; type: string; target?: string }[] }[];
};
const closure = fluidHoverClosure(manifest.items);

/** The sidebar-app block's components, as the route reads them from r/sidebar-app.json. */
const SHELL: StarterFile[] = manifest.items
	.find((i) => i.name === 'sidebar-app')!
	.files.filter((f) => f.type !== 'registry:page')
	.map((f) => ({
		type: f.type as StarterFile['type'],
		target: f.target!,
		content: readFileSync(f.path, 'utf8'),
	}));

/** Every combination of the six settings (1 × 3 × 2 × 5 × 3 × 17 = 1530). */
function allSettings(): StarterSettings[] {
	let combos: Record<string, string>[] = [{}];
	for (const [key, values] of Object.entries(SETTING_VALUES)) {
		combos = combos.flatMap((c) => (values as readonly string[]).map((v) => ({ ...c, [key]: v })));
	}
	return combos as unknown as StarterSettings[];
}

describe('starter slug', () => {
	it('spells every default as one word', () => {
		expect(starterSlug(STARTER_DEFAULTS)).toBe(DEFAULT_SLUG);
		expect(parseStarterSlug(DEFAULT_SLUG)).toEqual({ ok: true, settings: STARTER_DEFAULTS });
	});

	it('round-trips all 1530 combinations', () => {
		const combos = allSettings();
		expect(combos).toHaveLength(1530);
		for (const s of combos) {
			expect(parseStarterSlug(starterSlug(s)), `${starterSlug(s)}`).toEqual({
				ok: true,
				settings: s,
			});
		}
	});

	it('names only the settings that differ, in a fixed order', () => {
		expect(
			starterSlug({ ...STARTER_DEFAULTS, theme: 'dark', shape: 'pill', size: 'compact' }),
		).toBe('pill-compact-dark');
	});

	it('spells the sharp shape as its own word', () => {
		const sharp = { ...STARTER_DEFAULTS, shape: 'sharp' } as const;
		expect(starterSlug(sharp)).toBe('sharp');
		expect(parseStarterSlug('sharp')).toEqual({ ok: true, settings: sharp });
	});

	it('reads words in any order', () => {
		expect(parseStarterSlug('dark-pill-tabler')).toEqual({
			ok: true,
			settings: { ...STARTER_DEFAULTS, theme: 'dark', shape: 'pill', icons: 'tabler' },
		});
	});

	it('refuses unknown words and a setting given twice', () => {
		expect(parseStarterSlug('pill-sepia')).toMatchObject({ ok: false });
		expect(parseStarterSlug('pill-sharp')).toMatchObject({ ok: false });
		// Radix isn't ported, so its word is unknown here.
		expect(parseStarterSlug('radix')).toMatchObject({ ok: false });
	});
});

describe('starter item', () => {
	const names = new Set(manifest.items.map((i) => i.name.replace(/-base$/, '')));

	it('installs every component once, and only the chosen icon set', () => {
		const deps = starterRegistryDeps(manifest.items, { ...STARTER_DEFAULTS, icons: 'phosphor' });
		expect(new Set(deps).size).toBe(deps.length);
		expect(deps.filter((d) => d.endsWith('-base'))).toEqual([]);
		expect(deps.filter((d) => d.startsWith('icons-'))).toEqual(['icons-phosphor']);
		expect(deps.filter((d) => d.endsWith('-standard'))).toEqual([]);
		for (const name of names) {
			if (name.endsWith('-standard') || name.startsWith('icons-') || name === 'sidebar-app')
				continue;
			expect(deps, `${name}`).toContain(name);
		}
		expect(
			starterRegistryDeps(manifest.items, { ...STARTER_DEFAULTS, icons: 'lucide' }).some((d) =>
				d.startsWith('icons-'),
			),
		).toBe(false);
	});

	it('installs icons-fluid alone for Fluid, and the providers pass its map', () => {
		const s = { ...STARTER_DEFAULTS, icons: 'fluid' } as const;
		const deps = starterRegistryDeps(manifest.items, s);
		expect(deps.filter((d) => d.startsWith('icons-'))).toEqual(['icons-fluid']);
		const providers = starterFiles(s, SHELL, SITE).find((f) =>
			f.target.endsWith('providers.svelte'),
		)!.content;
		expect(providers).toContain(`import { fluidIcons } from '$LIB$/icons-fluid/index.js';`);
		expect(providers).toContain('icons={fluidIcons}');
		expect(
			(
				manifest.items.find((i) => i.name === 'icons-fluid') as unknown as {
					registryDependencies: string[];
				}
			).registryDependencies,
		).toEqual(['icon-context', 'shape-context']);
	});

	it('points every dependency at its served payload, relative to the starter', () => {
		const fluid = buildStarterItem(STARTER_DEFAULTS, manifest.items, SHELL, { site: SITE });
		expect(fluid.registryDependencies).toContain('../select.json');
		expect(fluid.registryDependencies.every((u) => /^\.\.\/[a-z-]+\.json$/.test(u))).toBe(true);
		// r/standard/starter/<slug>.json: standard twins beside it, the rest one level up.
		const standard = buildStarterItem(STARTER_DEFAULTS, manifest.items, SHELL, {
			site: SITE,
			hover: 'standard',
			closure,
		});
		expect(standard.registryDependencies).toContain('../select.json');
		expect(standard.registryDependencies).toContain('../use-fluid-hover.json');
		expect(standard.registryDependencies).toContain('../../utils.json');
	});

	it('writes the settings into the providers, and app.html sets the accent', () => {
		const s: StarterSettings = {
			base: 'base',
			shape: 'pill',
			size: 'compact',
			icons: 'phosphor',
			theme: 'dark',
			accent: 'violet',
		};
		const files = Object.fromEntries(
			starterFiles(s, SHELL, SITE).map((f) => [f.target, f.content]),
		);
		expect(files['+layout.svelte']).toContain(`import '@fontsource-variable/inter/opsz.css';`);
		expect(files['~/src/app.html']).toContain(
			`style="--fluid-accent: light-dark(#7F22FE, #A684FF)"`,
		);
		expect(
			starterFiles(STARTER_DEFAULTS, SHELL, SITE).find((f) => f.target === '~/src/app.html')!
				.content,
		).toContain(`style="--fluid-accent: #6B97FF"`);
		expect(files['providers.svelte']).toContain(`<ThemeProvider defaultMode="dark">`);
		expect(files['providers.svelte']).toContain(
			`<FluidProvider shape="pill" size="compact" icons={phosphorIcons}>`,
		);
		expect(files['sidebar-app/app-sidebar.svelte']).toContain(`from './nav-data.js'`);
		expect(Object.keys(files)).not.toContain('sidebar/+page.svelte');
	});

	it('keeps the setup item to components plus one wrapper', () => {
		const item = buildSetupItem(STARTER_DEFAULTS, manifest.items, { site: SITE });
		expect(item.type).toBe('registry:block');
		expect(item.files.map((f) => f.target)).toEqual(['fluid-root.svelte']);
	});

	it('lists no dependency the registry lacks', () => {
		for (const dep of starterRegistryDeps(manifest.items, STARTER_DEFAULTS)) {
			expect(names.has(dep), `${dep}`).toBe(true);
		}
	});
});

describe('generated starter files compile', () => {
	const MATRIX: StarterSettings[] = [
		STARTER_DEFAULTS,
		{
			base: 'base',
			shape: 'pill',
			size: 'compact',
			icons: 'lucide',
			theme: 'dark',
			accent: 'violet',
		},
		{
			base: 'base',
			shape: 'rounded',
			size: 'default',
			icons: 'tabler',
			theme: 'light',
			accent: 'red',
		},
		{
			base: 'base',
			shape: 'sharp',
			size: 'compact',
			icons: 'phosphor',
			theme: 'system',
			accent: 'red',
		},
		{
			base: 'base',
			shape: 'pill',
			size: 'default',
			icons: 'hugeicons',
			theme: 'dark',
			accent: 'teal',
		},
	];

	it.each(MATRIX.map((s) => [starterSlug(s), s] as const))('%s', (_slug, s) => {
		const svelte = [...starterFiles(s, SHELL, SITE), ...setupFiles(s, SITE)].filter((f) =>
			f.target.endsWith('.svelte'),
		);
		expect(svelte.length).toBeGreaterThan(5);
		for (const file of svelte) {
			const { warnings } = compile(file.content, { filename: file.target, generate: 'client' });
			expect(
				warnings.map((w) => w.message),
				`${file.target}`,
			).toEqual([]);
		}
	});
});

describe('the starter Copy prompt', () => {
	const settings: StarterSettings = {
		base: 'base',
		shape: 'pill',
		size: 'compact',
		icons: 'phosphor',
		theme: 'dark',
		accent: 'blue',
	};
	const prompt = buildStarterPrompt(SITE, settings);

	it('leads with the commands, carrying every setting in its slug', () => {
		const command = starterCommand(SITE, settings);
		expect(command).toContain('npx sv@latest create my-app');
		expect(command).toContain(
			`npx shadcn-svelte@latest add ${SITE}/r/starter/pill-compact-phosphor-dark.json --yes --overwrite`,
		);
		expect(prompt).toContain(command);
		expect(starterCommand(SITE, settings, 'standard')).toContain(
			`${SITE}/r/standard/starter/pill-compact-phosphor-dark.json`,
		);
	});

	it('names the settings in words and where to change them', () => {
		expect(prompt).toContain('Base UI, pill, compact size, Phosphor icons, dark theme');
		expect(prompt).toContain('src/lib/components/providers.svelte');
	});

	it('offers the setup install for an app that already exists', () => {
		expect(prompt).toContain(`${SITE}/r/setup/pill-compact-phosphor-dark.json --overwrite`);
		expect(prompt).toContain('<FluidRoot>');
	});

	it('follows the tone of voice: no em dashes', () => {
		expect(prompt).not.toContain('—');
	});

	it('leaves the craft to the skill and points at the changelog', () => {
		expect(prompt).toContain('npx skills add kitto/fluid-functionalism-svelte');
		expect(prompt).toContain(`${SITE}/changelog`);
	});
});

describe("the starter Copy prompt's heading font", () => {
	const settings = STARTER_DEFAULTS;

	it('adds nothing for Inter', () => {
		expect(buildStarterPrompt(SITE, settings, { font: 'inter', custom: null, weight: null })).toBe(
			buildStarterPrompt(SITE, settings),
		);
	});

	it('sets up Geist Serif from the geist package', () => {
		const prompt = buildStarterPrompt(SITE, settings, {
			font: 'geist-serif',
			custom: null,
			weight: null,
		});
		expect(prompt).toContain(', Geist Serif headings.');
		expect(prompt).toContain('node_modules/geist/dist/fonts/geist-serif/GeistSerif-Regular.woff2');
		expect(prompt).toContain('font-weight: 400 !important');
		expect(prompt).toContain('--fs-display: 32px');
		expect(prompt).not.toContain('—');
	});

	it('loads a variable Google family with its axes and the picked weight', () => {
		const prompt = buildStarterPrompt(SITE, settings, {
			font: 'custom',
			custom: { n: 'Fraunces', a: { opsz: [9, 144], wght: [100, 900] } },
			weight: 600,
		});
		expect(prompt).toContain(', Fraunces headings.');
		expect(prompt).toContain('family=Fraunces:opsz,wght@9..144,100..900');
		expect(prompt).toContain('font-weight: 600 !important; }');
		expect(prompt).not.toContain('h1 { font-weight: 700');
	});

	it("loads only the cuts a static family needs, with Auto's role weights", () => {
		const prompt = buildStarterPrompt(SITE, settings, {
			font: 'custom',
			custom: { n: 'DM Mono', w: [300, 400, 500] },
			weight: null,
		});
		expect(prompt).toContain('family=DM+Mono:wght@500&display=swap');
		expect(prompt).toContain(
			'font-weight: 550 !important; } and h1 { font-weight: 700 !important; }',
		);
		expect(prompt).toContain('DM Mono draws the nearest of its weights (300, 400, 500)');
		expect(prompt).not.toContain('—');
	});
});

describe("the starter Copy prompt's accent", () => {
	it('carries a preset in the slug and the app.html line', () => {
		const settings = { ...STARTER_DEFAULTS, accent: 'violet' } as const;
		const prompt = buildStarterPrompt(SITE, settings);
		expect(starterCommand(SITE, settings)).toContain('/r/starter/violet.json');
		expect(prompt).toContain('violet accent');
		expect(prompt).toContain('(violet, light-dark(#7F22FE, #A684FF))');
		// An existing app gets the tokens' blue, so it sets the preset itself.
		expect(prompt).toContain(`put style="--fluid-accent: light-dark(#7F22FE, #A684FF)" on <html>`);
	});

	it('asks nothing extra of an existing app for the default blue', () => {
		expect(buildStarterPrompt(SITE, STARTER_DEFAULTS)).not.toContain(`put style="--fluid-accent`);
	});

	it('names a custom color in words and where to set it, the slug keeping the preset', () => {
		const prompt = buildStarterPrompt(SITE, STARTER_DEFAULTS, undefined, '#123456');
		expect(prompt).toContain('#123456 accent');
		expect(prompt).not.toContain('blue accent');
		expect(prompt).toContain(`Change its value to "#123456"`);
		expect(prompt).toContain(`put style="--fluid-accent: #123456" on <html>`);
		expect(prompt).toContain(starterCommand(SITE, STARTER_DEFAULTS));
		expect(prompt).not.toContain('—');
	});
});
