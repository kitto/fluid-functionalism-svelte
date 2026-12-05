#!/usr/bin/env node
// @ts-nocheck: a standalone Node script the skill ships, checked by its tests, not the app types.
// Ported from mickadesign/fluid-functionalism skills/fluid-functionalism/scripts/stack.mjs @ 6c7bfa59
// Svelte: reads a SvelteKit project. There is no flavor verdict (this port ships the Base UI
// flavor only); installed files are known by the `Ported from mickadesign/fluid-functionalism`
// line each one starts with, or by importing a module only FF ships; ui items are folders
// (`$lib/components/ui/button/`), as shadcn-svelte installs them; the root is
// `src/routes/+layout.svelte`, and reduced motion counts through FluidProvider too.
//
// Read a project's stack the way the stack audit needs it: fresh, on every run.
//
// Every fact the audit turns on can be read back from the project in well
// under a second: the versions the components need, the two silent quality
// killers (reduced motion at the root, Inter's opsz axis), and which FF
// pieces are already installed. Reading them again each run means no cached
// verdict can drift from the code, so the skill never has to leave a record
// in the project. This prints what it read, with the file:line it read it
// from, and writes nothing.
//
// It reports facts. What each one costs the interface, and whether it is
// worth raising, lives in references/stack-audit.md.
//
//   node scripts/stack.mjs                 # the current directory
//   node scripts/stack.mjs apps/web --json
//
// No dependencies: plain Node 18+.

import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The first line of every file the registry installs names the upstream file it ports. */
export const FF_MARKER = /Ported from mickadesign\/fluid-functionalism\b/;

/** Modules only FF ships. A file that imports one of these is FF code (or code
 *  written against FF's system); stock shadcn-svelte never uses them. */
export const FF_MODULES = [
	'springs',
	'use-fluid-hover.svelte',
	'fluid-hover-highlight',
	'font-weight',
	'size-context',
	'type-scale',
	'shape-context',
	'surface-context',
	'surface-classes',
	'elevated',
	'icon-context',
	'fluid-provider',
	'key-cap',
	'use-touch-primary.svelte',
	'use-keyboard-nav-gate.svelte',
	'use-merge-split',
];

/** Lowest major each requirement accepts. */
export const REQUIRED_MAJOR = { svelte: 5, '@sveltejs/kit': 2, tailwindcss: 4, motion: 12 };

const FF_IMPORT = new RegExp(
	`(^|/)(${FF_MODULES.map(escapeRegExp).join('|')})(\\.js|\\.ts)?(/index(\\.js)?)?$`,
);

// Product code only: tests and stories are not what people use, and fixtures
// in them (a template that loads Inter, say) would read as the app's own.
const SKIP_DIRS = new Set([
	'node_modules',
	'.git',
	'.svelte-kit',
	'.vercel',
	'.netlify',
	'.wrangler',
	'.output',
	'.cache',
	'.agents',
	'.claude',
	'dist',
	'build',
	'out',
	'coverage',
	'static',
	'storybook-static',
	'__tests__',
	'__mocks__',
	'tests',
	'e2e',
]);
const NOT_PRODUCT = /\.(test|spec|stories)\.[cm]?[jt]s$|\.stories\.svelte$/;
const SOURCE_EXT = new Set(['.svelte', '.ts', '.js', '.mjs', '.cjs', '.css', '.html']);
const MAX_FILES = 8000;
const MAX_BYTES = 400_000;

function escapeRegExp(s) {
	return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** "^5.1.0" → 5; "workspace:*", "latest" → null. */
export function parseMajor(version) {
	const m = String(version ?? '').match(/(\d+)(?:\.\d+)?/);
	return m ? Number(m[1]) : null;
}

/** Every module specifier a source file imports, re-exports, or requires. */
export function importsOf(text) {
	return [
		...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"'\n]+)["']/g),
	].map((m) => m[1]);
}

/** FF code: a file the registry installed (its first line names its upstream
 *  file), or one that imports a module only FF ships. */
export const isFluidFile = (text, imports = importsOf(text)) =>
	FF_MARKER.test(text.split('\n', 1)[0] ?? '') || imports.some((s) => FF_IMPORT.test(s));

function readText(path) {
	try {
		return readFileSync(path, 'utf8');
	} catch {
		return null;
	}
}

/** JSON with comments and trailing commas (tsconfig, components.json). */
function readJsonc(path) {
	const text = readText(path);
	if (text === null) return null;
	let out = '';
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (c === '"') {
			let j = i + 1;
			while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
			out += text.slice(i, j + 1);
			i = j;
		} else if (c === '/' && text[i + 1] === '/') {
			while (i < text.length && text[i] !== '\n') i++;
			out += '\n';
		} else if (c === '/' && text[i + 1] === '*') {
			i = text.indexOf('*/', i + 2);
			if (i === -1) break;
			i++;
		} else out += c;
	}
	try {
		return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
	} catch {
		return null;
	}
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

const isFile = (path) => {
	try {
		return statSync(path).isFile();
	} catch {
		return false;
	}
};
const isDir = (path) => {
	try {
		return statSync(path).isDirectory();
	} catch {
		return false;
	}
};

function walk(root) {
	const files = [];
	const visit = (dir) => {
		let entries;
		try {
			entries = readdirSync(dir, { withFileTypes: true });
		} catch {
			return;
		}
		for (const e of entries) {
			if (files.length >= MAX_FILES) return;
			const path = join(dir, e.name);
			if (e.isDirectory()) {
				if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) visit(path);
			} else if (
				SOURCE_EXT.has(extname(e.name)) &&
				!e.name.endsWith('.d.ts') &&
				!NOT_PRODUCT.test(e.name)
			) {
				try {
					if (statSync(path).size <= MAX_BYTES) files.push(path);
				} catch {}
			}
		}
	};
	visit(root);
	return files;
}

/** `dir` and the directories above it, up to the repository root (the one
 *  holding .git) or, outside a repository, the filesystem root. */
function ancestors(dir) {
	const dirs = [];
	for (let d = dir; ; d = dirname(d)) {
		dirs.push(d);
		if (existsSync(join(d, '.git')) || dirname(d) === d) return dirs;
	}
}

/** Where a node_modules package resolved, walking up for hoisted workspaces. */
function installedVersion(root, name) {
	for (const dir of ancestors(root)) {
		const pkg = readJsonc(join(dir, 'node_modules', name, 'package.json'));
		if (pkg?.version) return pkg.version;
	}
	return null;
}

function packageManager(root, pkg) {
	if (pkg.packageManager) return pkg.packageManager.split('@')[0];
	const locks = [
		['pnpm-lock.yaml', 'pnpm'],
		['bun.lock', 'bun'],
		['bun.lockb', 'bun'],
		['yarn.lock', 'yarn'],
		['package-lock.json', 'npm'],
	];
	for (const dir of ancestors(root)) {
		const hit = locks.find(([file]) => existsSync(join(dir, file)));
		if (hit) return hit[1];
	}
	return null;
}

/** The `$lib` directory: svelte.config.js's `kit.files.lib` when it sets one. */
function libDir(root) {
	const config = ['svelte.config.js', 'svelte.config.mjs', 'svelte.config.ts']
		.map((name) => readText(join(root, name)))
		.find((text) => text !== null);
	const custom = config?.match(/\blib\s*:\s*["']([^"']+)["']/);
	return join(root, custom?.[1] ?? 'src/lib');
}

/** components.json aliases ("$lib/components/ui") to directories: `$lib` is
 *  SvelteKit's, anything else goes through svelte.config.js's `kit.alias`. */
function aliasDir(root, alias) {
	if (alias === '$lib' || alias.startsWith('$lib/')) return join(libDir(root), alias.slice(5));
	const config = readText(join(root, 'svelte.config.js')) ?? '';
	const [head, ...rest] = alias.split('/');
	const m = config.match(new RegExp(`["']?${escapeRegExp(head)}["']?\\s*:\\s*["']([^"']+)["']`));
	if (m) return join(root, m[1], ...rest);
	return join(root, 'src', ...rest);
}

/** How Inter is loaded, wherever it is loaded. Statuses: opsz (variable,
 *  optical size addressable), no-opsz (variable, no opsz axis requested),
 *  weight-range (a local variable file; opsz depends on the file), static,
 *  no-weight-range (a local face with no range: the axis is not addressable). */
export function interFindings(file, text) {
	const out = [];
	const add = (index, via, status) => out.push({ file, line: lineOf(text, index), via, status });
	for (const m of text.matchAll(/["'](@fontsource(?:-variable)?\/inter)(\/[^"']*)?["']/g)) {
		const variable = m[1].endsWith('-variable/inter');
		add(m.index, m[1], !variable ? 'static' : /opsz/.test(m[2] ?? '') ? 'opsz' : 'no-opsz');
	}
	for (const m of text.matchAll(
		/fonts\.googleapis\.com\/css2?\?[^"'\s)]*?family=Inter[:&"'\s)][^"'\s)]*/g,
	)) {
		add(
			m.index,
			'Google Fonts link',
			/opsz/.test(m[0]) ? 'opsz' : /wght@[\d;,.]*\d\.\.\d/.test(m[0]) ? 'no-opsz' : 'static',
		);
	}
	for (const m of text.matchAll(/rsms\.me\/inter\//g))
		add(m.index, 'rsms.me (InterVariable 4 carries opsz)', 'opsz');
	for (const m of text.matchAll(/@font-face\s*{([^}]*)}/g)) {
		if (!/font-family\s*:\s*["']?Inter/i.test(m[1])) continue;
		add(
			m.index,
			'@font-face',
			/font-weight\s*:\s*\d+\s+\d+/.test(m[1])
				? 'weight-range'
				: /InterVariable|variable/i.test(m[1])
					? 'no-weight-range'
					: 'static',
		);
	}
	return out;
}

/** Every name FF installs under: the catalog shipped beside this script (so
 *  the list moves with the skill version reading it). Only the catalog
 *  tables' registry-name column counts: these names also flag a project's
 *  own same-named folders as collisions, so a word from a description must
 *  never become one. */
export function registryNames() {
	// From the path string: a test runner's jsdom swaps in its own `URL` class.
	const here = dirname(fileURLToPath(import.meta.url));
	const md = readText(join(here, '..', 'references', 'components.md')) ?? '';
	const names = new Set();
	for (const row of md.split('\n').filter((line) => line.startsWith('|'))) {
		const column = row.split('|')[2] ?? '';
		for (const m of column.matchAll(/`([a-z][a-z0-9-]*)`/g)) names.add(m[1]);
	}
	return names;
}

/** Every source file under `dir`, at any depth (an item's folder). */
function filesIn(dir) {
	try {
		return readdirSync(dir, { withFileTypes: true, recursive: true })
			.filter((e) => e.isFile() && /\.(svelte|ts|js)$/.test(e.name) && !NOT_PRODUCT.test(e.name))
			.map((e) => join(e.parentPath ?? e.path, e.name));
	} catch {
		return [];
	}
}

export function readStack(input = '.') {
	const root = resolve(input);
	const pkg = readJsonc(join(root, 'package.json'));
	if (!pkg) throw new Error(`No readable package.json in ${root}. Pass the app's directory.`);
	const rel = (path) => relative(root, path) || '.';
	const declared = { ...pkg.devDependencies, ...pkg.peerDependencies, ...pkg.dependencies };
	const version = (name) => {
		const installed = installedVersion(root, name);
		const range = declared[name];
		if (!installed && !range) return null;
		return { name, version: installed ?? range, major: parseMajor(installed ?? range) };
	};

	const shadcn = readJsonc(join(root, 'components.json'));
	const aliases = {
		ui: '$lib/components/ui',
		lib: '$lib',
		hooks: '$lib/hooks',
		components: '$lib/components',
		...shadcn?.aliases,
	};
	const dirs = Object.fromEntries(
		['ui', 'lib', 'hooks', 'components'].map((k) => [k, aliasDir(root, aliases[k])]),
	);

	const files = walk(root);
	const texts = new Map(files.map((f) => [f, readText(f) ?? '']));

	// Entry CSS: components.json names it; otherwise the first file importing Tailwind.
	let entryCss = shadcn?.tailwind?.css ? join(root, shadcn.tailwind.css) : null;
	if (!entryCss || !existsSync(entryCss))
		entryCss =
			files.find(
				(f) =>
					f.endsWith('.css') && /@import\s+["']tailwindcss["']|@tailwind\s+base/.test(texts.get(f)),
			) ?? null;
	const css = entryCss ? (readText(entryCss) ?? '') : '';

	// Inventory. ui items are folders; lib items are a file or a folder; hooks
	// are files; blocks install one folder down in components.
	const catalog = registryNames();
	const installed = { fluid: [], builtOnFluid: [], collisions: [], other: [], files: [] };
	const seen = new Set();
	const entries = (dir) => {
		try {
			return readdirSync(dir, { withFileTypes: true });
		} catch {
			return [];
		}
	};
	const note = (kind, name, paths) => {
		const own = paths.filter((p) => !seen.has(p));
		if (!own.length) return;
		own.forEach((p) => seen.add(p));
		const fluid = own.filter((p) => isFluidFile(texts.get(p) ?? readText(p) ?? ''));
		if (!fluid.length) {
			if (kind === 'ui' && catalog.has(name)) installed.collisions.push(rel(join(dirs.ui, name)));
			else if (kind === 'ui') installed.other.push(name);
			return;
		}
		const marked = fluid.filter((p) => FF_MARKER.test((readText(p) ?? '').split('\n', 1)[0]));
		if (marked.length) {
			installed.fluid.push(name);
			// For scripts/upgrade.mjs, every file of the item (an index.ts carries no
			// header): `target` is the file's path inside its alias directory, as the
			// registry item names it.
			for (const p of own)
				installed.files.push({ item: name, kind, target: relative(dirs[kind], p), path: rel(p) });
		} else installed.builtOnFluid.push(name);
	};
	for (const e of entries(dirs.ui)) {
		if (e.isDirectory()) note('ui', e.name, filesIn(join(dirs.ui, e.name)));
	}
	for (const e of entries(dirs.components)) {
		const path = join(dirs.components, e.name);
		if (e.isDirectory() && path !== dirs.ui) note('components', e.name, filesIn(path));
	}
	for (const e of entries(dirs.hooks)) {
		if (e.isFile() && /\.(svelte\.)?(ts|js)$/.test(e.name))
			note('hooks', e.name.replace(/(\.svelte)?\.(ts|js)$/, ''), [join(dirs.hooks, e.name)]);
	}
	for (const e of entries(dirs.lib)) {
		const path = join(dirs.lib, e.name);
		if ([dirs.ui, dirs.hooks, dirs.components].includes(path)) continue;
		if (e.isDirectory()) note('lib', e.name, filesIn(path));
		else if (/\.(ts|js)$/.test(e.name)) note('lib', e.name.replace(/\.(ts|js)$/, ''), [path]);
	}
	// Which hover tree the files came from: r/standard/ installs carry the
	// standard highlight, whose header names upstream's standard folder.
	const hoverTree = installed.files.some((f) =>
		/registry\/standard\//.test((readText(join(root, f.path)) ?? '').split('\n', 1)[0]),
	)
		? 'standard'
		: installed.files.length
			? 'fluid'
			: null;

	const motionConfig = [];
	const inter = [];
	for (const [file, text] of texts) {
		const r = rel(file);
		for (const m of text.matchAll(/<(MotionConfig|FluidProvider)\b([^>]*)>/g)) {
			const value = m[2].match(/reducedMotion\s*=\s*{?\s*["'](\w+)["']/);
			motionConfig.push({
				file: r,
				line: lineOf(text, m.index),
				via: m[1],
				// FluidProvider always wraps its children in MotionConfig reducedMotion="user".
				reducedMotion: m[1] === 'FluidProvider' ? 'user' : (value?.[1] ?? null),
			});
		}
		inter.push(...interFindings(r, text));
	}

	const svelte = version('svelte');
	const kit = version('@sveltejs/kit');
	const tailwind = version('tailwindcss');
	const motion = version('motion');
	const v4Import = /@import\s+["']tailwindcss["']/.test(css);
	const check = (ok, text) => ({ ok, text });
	const requirements = [
		svelte
			? check(svelte.major >= REQUIRED_MAJOR.svelte, `svelte ${svelte.version}`)
			: check(false, 'svelte not found in package.json'),
		kit
			? check(kit.major >= REQUIRED_MAJOR['@sveltejs/kit'], `@sveltejs/kit ${kit.version}`)
			: check(
					null,
					'no @sveltejs/kit: the registry is tested in SvelteKit; a Vite app needs the same $lib alias',
				),
		tailwind
			? check(
					tailwind.major >= REQUIRED_MAJOR.tailwindcss && (v4Import || !entryCss),
					`tailwindcss ${tailwind.version}${entryCss ? `; ${rel(entryCss)} ${v4Import ? 'imports "tailwindcss"' : 'has no v4 @import'}` : ''}`,
				)
			: check(false, 'tailwindcss not found in package.json'),
		motion
			? check(motion.major >= REQUIRED_MAJOR.motion, `motion ${motion.version}`)
			: check(null, 'motion not installed yet; arrives with the first component'),
		!shadcn
			? check(false, 'no components.json: run shadcn-svelte init first')
			: check(isDir(dirs.lib), `components.json; ui alias ${aliases.ui} → ${rel(dirs.ui)}`),
		check(
			/--background\s*:/.test(css),
			entryCss ? `theme tokens (--background) in ${rel(entryCss)}` : 'no Tailwind entry CSS found',
		),
	];

	// Reduced motion only covers the app from the root layout or a component it
	// renders, so count the root files and what they import, two hops deep.
	const roots = [
		'src/routes/+layout.svelte',
		'src/app.html',
		'src/App.svelte',
		'src/main.ts',
		'index.html',
	]
		.map((p) => join(root, p))
		.filter(isFile);
	const nearRoot = new Set();
	let frontier = roots;
	for (let hop = 0; hop < 3 && frontier.length; hop++) {
		const next = [];
		for (const file of frontier) {
			if (nearRoot.has(rel(file))) continue;
			nearRoot.add(rel(file));
			if (hop === 2) continue;
			for (const spec of importsOf(texts.get(file) ?? readText(file) ?? '')) {
				const base = spec.startsWith('.')
					? resolve(dirname(file), spec)
					: spec.startsWith('$lib')
						? join(libDir(root), spec.slice(4))
						: null;
				if (!base) continue;
				const hit = [
					base,
					`${base}.svelte`,
					`${base}.ts`,
					`${base}.js`,
					join(base, 'index.ts'),
					join(base, 'index.js'),
				].find(isFile);
				if (hit) next.push(hit);
			}
		}
		frontier = next;
	}
	// Inter loaded by the root wins; loads elsewhere (a mockup, a showcase)
	// only matter when the root loads none.
	const rootInter = inter.filter((f) => nearRoot.has(f.file));
	const interShown = rootInter.length ? rootInter : inter;
	const interElsewhere = inter.length - interShown.length;
	// The root layout's own wrapper is the one to cite, ahead of the MotionConfig
	// a provider it renders holds.
	const rootFiles = new Set(roots.map(rel));
	const userMotion = [...motionConfig]
		.sort((a, b) => Number(rootFiles.has(b.file)) - Number(rootFiles.has(a.file)))
		.find((m) => m.reducedMotion === 'user' && nearRoot.has(m.file));
	const userElsewhere = motionConfig.filter(
		(m) => m.reducedMotion === 'user' && !nearRoot.has(m.file),
	);
	const rootMotion = motionConfig.filter((m) => nearRoot.has(m.file));
	const interOk = interShown.some((f) => f.status === 'opsz')
		? true
		: interShown.some((f) => f.status === 'weight-range') || !interShown.length
			? null
			: false;
	const at = (list) => list.map((m) => `${m.file}:${m.line}`).join(', ');
	const wiring = [
		userMotion
			? check(
					true,
					`${userMotion.via === 'FluidProvider' ? 'FluidProvider (reduced motion follows the OS)' : 'MotionConfig reducedMotion="user"'} at ${userMotion.file}:${userMotion.line}`,
				)
			: userElsewhere.length
				? check(
						null,
						`reduced motion wired only at ${at(userElsewhere)}: check it wraps the whole app`,
					)
				: rootMotion.length
					? check(false, `MotionConfig without reducedMotion="user" at ${at(rootMotion)}`)
					: check(
							false,
							'no FluidProvider or MotionConfig around the app: OS reduced motion is ignored by transform and layout animations',
						),
		inter.length
			? check(
					interOk,
					`Inter: ${interShown
						.slice(0, 3)
						.map((f) => `${f.status} via ${f.via} at ${f.file}:${f.line}`)
						.join('; ')}${interElsewhere ? ` (+${interElsewhere} outside the root)` : ''}`,
				)
			: check(
					null,
					'Inter not found: weight changes depend on whatever font the app loads (audit.mjs FONT measures it)',
				),
		check(
			/--hover\s*:/.test(css) ? true : null,
			/--hover\s*:/.test(css)
				? 'interaction tokens (--hover, --active) present'
				: 'interaction tokens not installed yet; arrive with the first component',
		),
	];

	// Decisions are the one thing code cannot show; the skill keeps them, with
	// consent, under a "Fluid Functionalism" heading in the project's agent notes.
	// In a monorepo those notes usually sit at the repository root, above the
	// app directory this reads.
	const above = ancestors(root);
	const noteDirs = existsSync(join(above.at(-1), '.git')) ? above : [root];
	const decisions = [];
	for (const dir of noteDirs) {
		for (const name of ['AGENTS.md', 'CLAUDE.md', '.github/copilot-instructions.md']) {
			const text = readText(join(dir, name));
			const m = text?.match(/^#+\s*Fluid Functionalism\b.*$/m);
			if (m) decisions.push(`${rel(join(dir, name))}:${lineOf(text, m.index)}`);
		}
	}

	return {
		root,
		framework: {
			name: kit ? 'SvelteKit' : svelte ? 'Svelte' : 'unknown framework',
			roots: roots.map(rel),
		},
		packageManager: packageManager(root, pkg),
		typescript: existsSync(join(root, 'tsconfig.json')),
		requirements,
		wiring,
		motionConfig,
		inter,
		installed,
		hoverTree,
		decisions,
	};
}

function report(s) {
	const mark = (ok) => (ok === true ? 'ok  ' : ok === false ? 'MISS' : '--  ');
	const rows = (label, items) =>
		items.map((c, i) => `${(i ? '' : label).padEnd(10)}${mark(c.ok)} ${c.text}`);
	const names = (list) => (list.length ? list.join(', ') : 'none');
	const lines = [
		`Fluid Functionalism for Svelte stack: ${s.root}`,
		'Read fresh from the files cited. Nothing is cached or written.',
		'',
		`PROJECT   ${s.framework.name}; ${s.packageManager ?? 'package manager unknown'}${s.typescript ? '; TypeScript' : ''}`,
		`          root files: ${names(s.framework.roots)}`,
		...rows('REQUIRE', s.requirements),
		...rows('WIRING', s.wiring),
		`INSTALLED FF: ${names(s.installed.fluid)}${s.hoverTree ? ` (${s.hoverTree} hover tree)` : ''}`,
	];
	if (s.installed.builtOnFluid.length)
		lines.push(`          built on FF: ${s.installed.builtOnFluid.join(', ')}`);
	if (s.installed.collisions.length)
		lines.push(
			`          same name as an FF item but not FF code (diff before any --overwrite): ${s.installed.collisions.join(', ')}`,
		);
	if (s.installed.other.length)
		lines.push(
			`          other ui folders: ${s.installed.other.length} (${s.installed.other.slice(0, 8).join(', ')}${s.installed.other.length > 8 ? ', …' : ''})`,
		);
	lines.push(
		`DECISIONS ${s.decisions.length ? `read ${s.decisions.join(', ')}` : 'none recorded'}`,
	);
	lines.push(
		'',
		'Facts, not advice: references/stack-audit.md says what each one costs and when it is worth raising.',
	);
	return lines.join('\n');
}

/** Whether Node was started on this file. Both sides go through realpath: a
 *  skill installed globally is usually a symlink (~/.claude/skills/… →
 *  ~/.agents/skills/…), and Node reports the main module by its real path. */
function isMain() {
	try {
		return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
	} catch {
		return false;
	}
}

if (process.argv[1] && isMain()) {
	const args = process.argv.slice(2);
	try {
		const stack = readStack(args.find((a) => !a.startsWith('--')) ?? '.');
		console.log(args.includes('--json') ? JSON.stringify(stack, null, 2) : report(stack));
	} catch (error) {
		console.error(error.message);
		process.exit(1);
	}
}
