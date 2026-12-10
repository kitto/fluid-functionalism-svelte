// Ported from mickadesign/fluid-functionalism tests/skill-stack.test.mjs, skill-upgrade.test.mjs
// and skill-audit.test.mjs @ d26eb157
// Svelte: one file for the three scripts. Projects are SvelteKit fixtures written to a temp
// directory, with installed files taken from the registry source (the `#lib` imports rewritten to
// `$lib`, as shadcn-svelte does), and the upgrade check reads a fixture registry built the same
// way, so the tests need no registry build. No flavor tests: the port has one flavor.
//
// The skill reads a project's stack fresh on every run instead of caching
// verdicts in the user's repo. That only holds up if the read is as good as a
// cache: the checks must cite where they looked, and the scripts must never
// write. The drift guards fail when the registry grows something the scripts
// would not recognize once installed.
import { execFileSync } from 'node:child_process';
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
	FF_MODULES,
	REQUIRED_MAJOR,
	importsOf,
	interFindings,
	isFluidFile,
	parseMajor,
	readStack,
	registryNames,
} from '../skills/fluid-functionalism-svelte/scripts/stack.mjs';
import {
	checkUpgrade,
	diffLines,
	normalize,
} from '../skills/fluid-functionalism-svelte/scripts/upgrade.mjs';
import {
	DURATION_TOKENS_MS,
	LADDER_PX,
	classifyHover,
	isOnLadder,
	isOnToken,
	parseDurations,
} from '../skills/fluid-functionalism-svelte/scripts/audit.mjs';

const SCRIPTS = 'skills/fluid-functionalism-svelte/scripts';
const registry = JSON.parse(readFileSync('registry.json', 'utf8')) as {
	items: {
		name: string;
		type: string;
		registryDependencies?: string[];
		files?: { path: string; type: string; target?: string }[];
	}[];
};
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

const created: string[] = [];
afterAll(() => {
	for (const dir of created) rmSync(dir, { recursive: true, force: true });
});
const temp = (prefix: string) => {
	const dir = mkdtempSync(join(tmpdir(), prefix));
	created.push(dir);
	return dir;
};

/** Writes a throwaway project; keys are paths, values file contents. */
function project(files: Record<string, string | object>) {
	const dir = temp('ff-stack-');
	for (const [path, content] of Object.entries(files)) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(
			join(dir, path),
			typeof content === 'string' ? content : JSON.stringify(content, null, 2),
		);
	}
	return dir;
}

const KIND_DIR: Record<string, string> = {
	'registry:ui': 'src/lib/components/ui',
	'registry:lib': 'src/lib',
	'registry:hook': 'src/lib/hooks',
	'registry:component': 'src/lib/components',
};
/** A registry file as an install writes it into the project. */
const installed = (path: string) => readFileSync(path, 'utf8').replaceAll("'#lib/", "'$lib/");
/** A registry file as the built JSON carries it (shadcn-svelte's placeholders). */
const built = (path: string) =>
	readFileSync(path, 'utf8')
		.replaceAll("'#lib/utils.js'", "'$UTILS$.js'")
		.replaceAll("'#lib/hooks/", "'$HOOKS$/")
		.replaceAll("'#lib/components/ui/", "'$COMPONENTS$/ui/")
		.replaceAll("'#lib/", "'$LIB$/");
/** The project files the named items install. */
function install(...names: string[]) {
	const files: Record<string, string> = {};
	for (const name of names) {
		const item = registry.items.find((i) => i.name === name)!;
		for (const f of item.files ?? []) {
			if (KIND_DIR[f.type] && f.target)
				files[`${KIND_DIR[f.type]}/${f.target}`] = installed(f.path);
		}
	}
	return files;
}
/** A registry directory serving the named items at <name>.json, as the site's /r does. */
function fixtureRegistry(...names: string[]) {
	const dir = temp('ff-registry-');
	const index = [];
	for (const name of names) {
		const item = registry.items.find((i) => i.name === name)!;
		const served = name.replace(/-base$/, '');
		const json = {
			name: item.name,
			type: item.type,
			registryDependencies: item.registryDependencies ?? [],
			files: (item.files ?? []).map((f) => ({
				type: f.type,
				target: f.target,
				content: built(f.path),
			})),
		};
		writeFileSync(join(dir, `${served}.json`), JSON.stringify(json));
		index.push({ name: item.name, relativeUrl: `${served}.json` });
	}
	writeFileSync(join(dir, 'index.json'), JSON.stringify(index));
	return dir;
}

const WIRED = {
	'package.json': {
		name: 'app',
		devDependencies: { svelte: '^5.40.0', '@sveltejs/kit': '^2.40.0', tailwindcss: '^4.1.0' },
		dependencies: { motion: '^12.0.0', '@fontsource-variable/inter': '^5.0.0' },
	},
	'pnpm-lock.yaml': '',
	'components.json': {
		tailwind: { css: 'src/app.css' },
		aliases: {
			lib: '$lib',
			utils: '$lib/utils',
			ui: '$lib/components/ui',
			hooks: '$lib/hooks',
			components: '$lib/components',
		},
	},
	'src/app.css': '@import "tailwindcss";\n:root {\n\t--background: white;\n\t--hover: black;\n}\n',
	'src/routes/+layout.svelte': `<script lang="ts">
	import '@fontsource-variable/inter/opsz.css';
	import { FluidProvider } from '$lib/fluid-provider';
	let { children } = $props();
</script>

<FluidProvider>{@render children()}</FluidProvider>
`,
};

describe('stack helpers', () => {
	it('reads the major from installed versions and ranges', () => {
		expect(parseMajor('^5.40.0')).toBe(5);
		expect(parseMajor('2.1')).toBe(2);
		expect(parseMajor('workspace:*')).toBe(null);
	});

	it('collects imports, re-exports and dynamic imports', () => {
		const text = `import a from 'a';\nexport { b } from "$lib/b";\nconst c = await import('./c.js');`;
		expect(importsOf(text)).toEqual(['a', '$lib/b', './c.js']);
	});

	it('knows FF code by its header line, or by a module only FF ships under any alias', () => {
		expect(isFluidFile('// Ported from mickadesign/fluid-functionalism registry/x.tsx @ 1\n')).toBe(
			true,
		);
		expect(isFluidFile(`import { spring } from '$lib/springs.js';`)).toBe(true);
		expect(isFluidFile(`import { useFluidHover } from '#app/hooks/use-fluid-hover.svelte';`)).toBe(
			true,
		);
		expect(isFluidFile(`import { cn } from '$lib/utils.js';`)).toBe(false);
	});
});

describe('Inter detection', () => {
	it('separates Fontsource with and without the opsz axis', () => {
		expect(interFindings('a.ts', `import '@fontsource-variable/inter/opsz.css';`)[0].status).toBe(
			'opsz',
		);
		expect(interFindings('a.ts', `import '@fontsource-variable/inter';`)[0].status).toBe('no-opsz');
		expect(interFindings('a.ts', `import '@fontsource/inter/400.css';`)[0].status).toBe('static');
	});

	it('reads Google Fonts links and @font-face rules', () => {
		const link = (q: string) =>
			interFindings(
				'app.html',
				`<link href="https://fonts.googleapis.com/css2?family=${q}" rel="stylesheet">`,
			)[0].status;
		expect(link('Inter:opsz,wght@14..32,100..900')).toBe('opsz');
		expect(link('Inter:wght@100..900')).toBe('no-opsz');
		expect(link('Inter')).toBe('static');
		const face = (body: string) =>
			interFindings('a.css', `@font-face { font-family: Inter; ${body} }`)[0].status;
		expect(face('src: url(InterVariable.woff2); font-weight: 100 900;')).toBe('weight-range');
		expect(face('src: url(InterVariable.woff2);')).toBe('no-weight-range');
		expect(face('src: url(Inter-Regular.woff2); font-weight: 400;')).toBe('static');
	});
});

describe('readStack on a project', () => {
	it('reads a wired project with every check passing and its sources cited', () => {
		const dir = project({
			...WIRED,
			...install('button-base', 'springs', 'use-fluid-hover', 'fluid-provider'),
		});
		const s = readStack(dir);
		expect(s.framework.name).toBe('SvelteKit');
		expect(s.packageManager).toBe('pnpm');
		expect(s.requirements.every((c: { ok: boolean | null }) => c.ok === true)).toBe(true);
		expect(s.wiring.map((c: { ok: boolean | null }) => c.ok)).toEqual([true, true, true]);
		expect(s.wiring[0].text).toContain('FluidProvider');
		expect(s.wiring[0].text).toContain('src/routes/+layout.svelte:');
		expect(s.wiring[1].text).toContain(
			'opsz via @fontsource-variable/inter at src/routes/+layout.svelte:2',
		);
		expect(s.installed.fluid).toEqual(
			expect.arrayContaining([
				'button',
				'springs',
				'use-fluid-hover',
				'fluid-hover-highlight',
				'fluid-provider',
			]),
		);
		expect(s.hoverTree).toBe('fluid');
	});

	it('flags a stock folder that shares an item name, and names the rest', () => {
		const dir = project({
			...WIRED,
			'src/lib/components/ui/card/card.svelte': `<script lang="ts">\n\timport { cn } from '$lib/utils.js';\n</script>\n`,
			'src/lib/components/ui/avatar/avatar.svelte': '<span></span>\n',
		});
		const s = readStack(dir);
		expect(s.installed.collisions).toEqual(['src/lib/components/ui/card']);
		expect(s.installed.other).toEqual(['avatar']);
	});

	it('names each blocked requirement and wiring gap on an older stack', () => {
		const dir = project({
			'package.json': { devDependencies: { svelte: '^4.2.0', tailwindcss: '^3.4.0' } },
			'src/app.css': '@tailwind base;\n',
			'src/routes/+layout.svelte': '<slot />\n',
		});
		const s = readStack(dir);
		const text = (list: { ok: boolean | null; text: string }[]) =>
			list.filter((c) => c.ok === false).map((c) => c.text);
		expect(text(s.requirements)).toEqual([
			'svelte ^4.2.0',
			'tailwindcss ^3.4.0; src/app.css has no v4 @import',
			'no components.json: run shadcn-svelte init first',
			'theme tokens (--background) in src/app.css',
		]);
		expect(text(s.wiring)).toEqual([
			'no FluidProvider or MotionConfig around the app: OS reduced motion is ignored by transform and layout animations',
		]);
	});

	it('reads product code only: tests and stories never count', () => {
		const dir = project({
			...WIRED,
			'src/routes/+layout.svelte': '<slot />\n',
			'src/lib/demo.stories.svelte': `<MotionConfig reducedMotion="user"></MotionConfig>`,
			'tests/setup.ts': `import '@fontsource-variable/inter/opsz.css';`,
		});
		const s = readStack(dir);
		expect(s.motionConfig).toEqual([]);
		expect(s.inter).toEqual([]);
	});

	it('finds the standard hover tree from the files it installed', () => {
		const files: Record<string, string | object> = {
			...WIRED,
			'src/lib/hooks/use-fluid-hover.svelte.ts': installed(
				'registry/standard/hooks/use-fluid-hover.svelte.ts',
			),
		};
		expect(readStack(project(files)).hoverTree).toBe('standard');
	});

	it('finds decisions at the repository root, above the app', () => {
		const dir = project({
			'.git/HEAD': 'ref: refs/heads/main\n',
			'AGENTS.md': '# Notes\n\n## Fluid Functionalism\n- Fluid hover: declined.\n',
			...Object.fromEntries(Object.entries(WIRED).map(([k, v]) => [`apps/web/${k}`, v])),
		});
		expect(readStack(join(dir, 'apps/web')).decisions).toEqual(['../../AGENTS.md:3']);
	});

	it('writes nothing, from the command line either', () => {
		const dir = project({ ...WIRED, ...install('springs') });
		const before = readdirSync(dir, { recursive: true }).sort();
		const out = execFileSync('node', [join(SCRIPTS, 'stack.mjs'), dir], { encoding: 'utf8' });
		expect(out).toContain('INSTALLED FF: springs');
		expect(readdirSync(dir, { recursive: true }).sort()).toEqual(before);
	});

	it('runs through a symlinked skill folder, the way global installs link it', () => {
		const link = join(temp('ff-link-'), 'skill');
		symlinkSync(join(process.cwd(), 'skills/fluid-functionalism-svelte'), link);
		const out = execFileSync('node', [join(link, 'scripts/stack.mjs'), project(WIRED)], {
			encoding: 'utf8',
		});
		expect(out).toContain('Fluid Functionalism for Svelte stack');
	});

	it('fails loudly outside a project', () => {
		expect(() => readStack(temp('ff-empty-'))).toThrow(/No readable package.json/);
	});
});

describe('the stack script keeps up with the registry', () => {
	const names = registryNames();

	it('knows every catalog name the registry serves', () => {
		const served = new Set(registry.items.map((i) => i.name.replace(/-base$/, '')));
		for (const name of names) expect(served, `catalog names ${name}`).toContain(name);
	});

	it('only fingerprints modules the registry actually ships', () => {
		const targets = registry.items.flatMap((i) => (i.files ?? []).map((f) => f.target ?? ''));
		for (const mod of FF_MODULES) {
			expect(
				targets.some(
					(t) => t === `${mod}.ts` || t.startsWith(`${mod}/`) || t === `${mod}.svelte.ts`,
				),
				`${mod} is not a file or folder any registry item installs`,
			).toBe(true);
		}
	});

	it('accepts the versions the registry is built and tested on', () => {
		const declared = { ...pkg.devDependencies, ...pkg.dependencies };
		for (const [name, major] of Object.entries(REQUIRED_MAJOR))
			expect(parseMajor(declared[name]), `${name} major`).toBeGreaterThanOrEqual(major as number);
	});
});

describe('normalize and diffLines', () => {
	it('drops what an install rewrites: placeholders, aliases, extensions, line endings', () => {
		expect(normalize(`import { cn } from '$UTILS$.js';\r\n`)).toBe(
			normalize(`import { cn } from '$lib/utils.js';`),
		);
		expect(normalize(`import x from '$LIB$/omit.js';`)).toBe(`import x from 'omit';`);
		expect(normalize(`import x from 'motion';  `)).toBe(`import x from 'motion';`);
	});

	it('marks the removed and added lines and keeps the rest', () => {
		expect(diffLines(['a', 'b', 'c'], ['a', 'x', 'c'])).toEqual([
			['=', 'a'],
			['-', 'b'],
			['+', 'x'],
			['=', 'c'],
		]);
	});
});

describe('checkUpgrade', () => {
	it('sorts every installed file into current, differs, or unmatched', async () => {
		const files = install('springs', 'use-fluid-hover', 'size-context');
		files['src/lib/springs.ts'] += '// a local edit\n';
		const dir = project({ ...WIRED, ...files });
		const reg = fixtureRegistry('springs', 'use-fluid-hover', 'size-context');
		const check = await checkUpgrade(dir, { registry: reg });
		const by = (status: string) =>
			check.results
				.filter((r: { status: string }) => r.status === status)
				.map((r: { path: string }) => r.path);
		expect(by('differs')).toEqual(['src/lib/springs.ts']);
		// size-context ships type-scale.ts beside its folder: found through the index.
		expect(by('current')).toEqual(
			expect.arrayContaining(['src/lib/type-scale.ts', 'src/lib/hooks/use-fluid-hover.svelte.ts']),
		);
		expect(by('unmatched')).toEqual([]);
		const springs = check.results.find((r: { path: string }) => r.path === 'src/lib/springs.ts');
		expect(springs?.diff).toContain('- // a local edit');
	});

	it('compares a base item served at its plain name', async () => {
		const dir = project({ ...WIRED, ...install('button-base') });
		const check = await checkUpgrade(dir, { registry: fixtureRegistry('button-base') });
		expect(check.results.map((r: { status: string }) => r.status)).toEqual([
			'current',
			'current',
			'current',
		]);
	});

	it('fails when the registry has no index, instead of matching nothing', async () => {
		await expect(checkUpgrade(project(WIRED), { registry: temp('ff-noindex-') })).rejects.toThrow(
			/no registry index/,
		);
	});

	it('writes nothing, from the command line either', () => {
		const dir = project({ ...WIRED, ...install('springs') });
		const before = readdirSync(dir, { recursive: true }).sort();
		const out = execFileSync(
			'node',
			[join(SCRIPTS, 'upgrade.mjs'), dir, '--registry', fixtureRegistry('springs')],
			{ encoding: 'utf8' },
		);
		expect(out).toContain('CURRENT   springs');
		expect(readdirSync(dir, { recursive: true }).sort()).toEqual(before);
	});
});

describe('audit helpers', () => {
	it('parses computed transition durations in s and ms', () => {
		expect(parseDurations('0.15s, 80ms')).toEqual([150, 80]);
	});

	it("treats Tailwind's bare 150ms transition as off-token", () => {
		expect(isOnToken(150)).toBe(false);
		expect(isOnToken(80)).toBe(true);
	});

	it('accepts the ladder within a pixel of tolerance', () => {
		expect(isOnLadder(36.5)).toBe(true);
		expect(isOnLadder(32)).toBe(false);
	});

	it("names FF's hook before anything else it observes", () => {
		expect(classifyHover({ ffAttr: true, overlayMoved: true, rowFill: true })).toBe('glide');
	});
});

describe('audit tokens match the registry', () => {
	const files: string[] = [];
	const walk = (dir: string) => {
		for (const name of readdirSync(dir)) {
			const path = join(dir, name);
			if (statSync(path).isDirectory()) walk(path);
			else if (/\.(svelte|ts)$/.test(path)) files.push(path);
		}
	};
	walk('registry');
	const source = files.map((f) => readFileSync(f, 'utf8')).join('\n');

	it('knows every CSS duration the registry uses routinely', () => {
		const counts: Record<string, number> = {};
		for (const [, ms] of source.matchAll(/\bduration-(\d+)\b/g)) counts[ms] = (counts[ms] ?? 0) + 1;
		// Three or fewer uses is an exception, and the audit is right to report it.
		const routine = Object.entries(counts)
			.filter(([, n]) => n > 3)
			.map(([ms]) => Number(ms));
		for (const ms of routine)
			expect(DURATION_TOKENS_MS, `registry uses duration-${ms} routinely`).toContain(ms);
	});

	it('uses the size ladder that size-context ships', () => {
		const sizeContext = readFileSync('registry/default/lib/size-context/size-context.ts', 'utf8');
		const controls = [...sizeContext.matchAll(/control:\s*'h-(\d+)'/g)].map(
			([, n]) => Number(n) * 4,
		);
		expect(controls.length).toBeGreaterThan(0);
		expect([...LADDER_PX].sort()).toEqual([...new Set(controls)].sort());
	});
});
