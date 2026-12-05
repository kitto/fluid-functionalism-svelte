// The install test: `shadcn-svelte add` puts registry items into a fresh SvelteKit app, which
// then type-checks and builds.
//
//   pnpm registry:build && node scripts/install-test.mjs [--kit 2|3] [item ...]
//   node scripts/install-test.mjs standard/ask-user-questions    one item on standard hover
//   node scripts/install-test.mjs --starter pill-compact-dark       the starter, into an app laid
//                                                                   out as `sv create` makes one
//
// Items default to every item in registry.json, by their served names (`button`, not
// `button-base`). `--kit 3` (default) is an app on this repo's toolchain with `#lib`
// aliases; `--kit 2` is a SvelteKit 2 app with `$lib`, what most projects still run.
//
// Offline from shadcn-svelte.com: static/r is served on localhost, along with an empty style index
// at r/styles/<style>/index.json (the CLI reads the configured registry's index before it adds a
// URL; its default style is `nova`). The CLI sends every fetch through a proxy and ignores NO_PROXY, so a proxy that only
// reaches that server is passed with --proxy. @mattpilott/base-ui-svelte comes from npm, at the range
// the registry items declare.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const kitFlag = args.indexOf('--kit');
const kit = kitFlag === -1 ? '3' : args.splice(kitFlag, 2)[1];
// The starter (src/lib/starter): its payload is built here, as the /r/starter route builds it,
// and served beside the registry. `standard/<slug>` takes the standard-hover twin.
const starterFlag = args.indexOf('--starter');
const starter = starterFlag === -1 ? null : args.splice(starterFlag, 2)[1];
if (starter && kit !== '3') fail('--starter needs --kit 3: sv create makes SvelteKit 3 apps');
// Standard hover installs at fluid hover's paths, so it goes in an app of its own: pass
// `standard/<item>` (served under r/standard/) to install an item on the standard hover chain.
const items = starter
	? []
	: args.length
		? args
		: JSON.parse(readFileSync(join(ROOT, 'registry.json'), 'utf8'))
				.items.filter((item) => !item.name.endsWith('-standard'))
				.map((item) => item.name.replace(/-base$/, ''));
const STYLE = 'nova';

if (!existsSync(join(ROOT, 'static/r/index.json')))
	fail('static/r is missing: run pnpm registry:build');

function fail(message) {
	console.error(`install-test: ${message}`);
	process.exit(1);
}

// Async, so the registry and proxy servers in this process keep answering while it runs. Stdin is
// closed: the CLI has prompts that `--yes` does not cover, and a closed stdin takes their default.
async function run(cmd, cmdArgs, cwd) {
	console.log(`\n$ ${cmd} ${cmdArgs.join(' ')}`);
	const code = await new Promise((done) =>
		spawn(cmd, cmdArgs, { cwd, stdio: ['ignore', 'inherit', 'inherit'] }).on('close', done),
	);
	if (code !== 0) fail(`${cmd} ${cmdArgs[0]} failed (exit ${code})`);
}

// --- each item's registry dependencies cover its imports ----------------------------------------
//
// One `add` of every item puts each item's providers in the app whether or not the item names
// them, so a missing `registryDependencies` entry would still build. Check each item alone: every
// `$LIB$`, `$UTILS$`, `$COMPONENTS$` and `$HOOKS$` import in it or its dependencies must be a file
// that one of them installs, and every package it imports one of them names.
const PLACEHOLDERS = {
	$LIB$: 'registry:lib',
	$UTILS$: 'registry:lib',
	$COMPONENTS$: 'registry:ui',
	$HOOKS$: 'registry:hook',
};

function readItem(name) {
	return JSON.parse(readFileSync(join(ROOT, 'static/r', `${name}.json`), 'utf8'));
}

// A dependency is a URL relative to the item that names it (`./x.json`, `../x.json`), or a bare
// name the CLI looks up in its style's index, like shadcn's own `skeleton` (served below).
const STYLE_ITEMS = {
	skeleton: {
		registryDependencies: ['utils.json'],
		files: ['skeleton.svelte', 'index.ts'].map((file) => ({
			type: 'registry:ui',
			target: `skeleton/${file}`,
			content: '',
		})),
	},
};

function dependencyName(from, ref) {
	if (!ref.endsWith('.json')) return ref;
	return posix.join(posix.dirname(from), ref).replace(/\.json$/, '');
}

function missingImports(name) {
	const closure = new Map();
	const missing = new Set();
	const queue = [name];
	while (queue.length) {
		const next = queue.pop();
		if (closure.has(next)) continue;
		const item =
			STYLE_ITEMS[next] ??
			(existsSync(join(ROOT, 'static/r', `${next}.json`)) ? readItem(next) : undefined);
		if (!item) {
			missing.add(`${next}.json`);
			continue;
		}
		closure.set(next, item);
		queue.push(...(item.registryDependencies ?? []).map((ref) => dependencyName(next, ref)));
	}
	const provided = new Set();
	for (const item of closure.values()) {
		for (const file of item.files ?? []) provided.add(`${file.type}:${file.target}`);
	}
	for (const item of closure.values()) {
		for (const file of item.files ?? []) {
			for (const [, specifier] of file.content.matchAll(/['"](\$[A-Z]+\$[^'"]*)['"]/g)) {
				const [, placeholder, rest] = /^(\$[A-Z]+\$)\/?(.*)$/.exec(specifier);
				// `registry:ui` files install under `$COMPONENTS$/ui/`; a block's `registry:component`
				// files under `$COMPONENTS$/` itself.
				const path = placeholder === '$UTILS$' ? 'utils.js' : rest.replace(/^ui\//, '');
				const target = path.replace(/\.js$/, '.ts');
				const type =
					placeholder === '$COMPONENTS$' && !rest.startsWith('ui/')
						? 'registry:component'
						: PLACEHOLDERS[placeholder];
				if (!provided.has(`${type}:${target}`)) missing.add(specifier);
			}
		}
	}
	// Bare imports have to be npm `dependencies` of an item in the closure: one `add` of every
	// item would install a package another item names.
	const packages = new Set();
	for (const item of closure.values()) {
		for (const dep of item.dependencies ?? [])
			packages.add(packageName(dep.replace(/(.)@.*$/, '$1')));
	}
	for (const item of closure.values()) {
		for (const file of item.files ?? []) {
			for (const [, specifier] of file.content.matchAll(
				/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"./$#\s][^'"\s]*)['"]/g,
			)) {
				const pkg = packageName(specifier);
				if (!APP_PACKAGES.has(pkg) && !packages.has(pkg)) missing.add(specifier);
			}
		}
	}
	return [...missing];
}

// What every app has: Svelte itself and SvelteKit's own modules.
const APP_PACKAGES = new Set(['svelte', '@sveltejs/kit']);

function packageName(specifier) {
	const parts = specifier.split('/');
	return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

const uncovered = items
	.map((item) => [item, missingImports(item)])
	.filter(([, missing]) => missing.length);
if (uncovered.length) {
	fail(
		`registryDependencies and dependencies do not cover these imports:\n${uncovered
			.map(([item, missing]) => `  ${item}: ${missing.join(', ')}`)
			.join('\n')}`,
	);
}

// --- the registry, served locally ---------------------------------------------------------------

const served = mkdtempSync(join(tmpdir(), 'ff-registry-'));
cpSync(join(ROOT, 'static/r'), join(served, 'r'), { recursive: true });
mkdirSync(join(served, 'r/styles', STYLE), { recursive: true });
const registry = http.createServer((req, res) => {
	const path = join(served, decodeURIComponent(new URL(req.url, 'http://x').pathname));
	if (!path.startsWith(served) || !existsSync(path)) {
		console.error(`install-test: 404 ${req.url}`);
		return res.writeHead(404).end();
	}
	res.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync(path));
});
const registryPort = await listen(registry);
const registryHost = `127.0.0.1:${registryPort}`;

// Upstream's reveal and data-table name shadcn's own `skeleton`, a bare name the CLI looks up in
// the style index. Offline, shadcn-svelte's copy in tests/fixtures stands in for it.
const SHADCN = join(ROOT, 'tests/fixtures/shadcn-svelte');
const skeleton = {
	name: 'skeleton',
	type: 'registry:ui',
	// shadcn-svelte's names its own `utils`; ours is the same file, served beside it.
	registryDependencies: [`http://${registryHost}/r/utils.json`],
	files: ['skeleton.svelte', 'index.ts'].map((file) => ({
		type: 'registry:ui',
		target: `skeleton/${file}`,
		// As shadcn-svelte's registry build serves it: `$lib/utils.js` becomes the placeholder the CLI
		// swaps for the app's utils alias.
		content: readFileSync(join(SHADCN, 'skeleton', `${file}.txt`), 'utf8').replaceAll(
			'$lib/utils.js',
			'$UTILS$.js',
		),
	})),
};
writeFileSync(
	join(served, 'r/styles', STYLE, 'index.json'),
	`${JSON.stringify([{ name: 'skeleton', type: 'registry:ui', relativeUrl: 'skeleton.json', registryDependencies: skeleton.registryDependencies, files: skeleton.files.map(({ target, type }) => ({ target, type })) }])}\n`,
);
writeFileSync(join(served, 'r/styles', STYLE, 'skeleton.json'), `${JSON.stringify(skeleton)}\n`);

// The starter's payload, built by the route's own code and served where the route serves it.
const starterPath = starter
	? `${starter.startsWith('standard/') ? 'standard/' : ''}starter/${starter.replace(/^standard\//, '')}`
	: null;
if (starter) {
	// The route's modules load through Vite, which reads tsconfig.json, which extends
	// `$app/tsconfig`: `svelte-kit sync` writes it, and a fresh checkout has none.
	await run(join(ROOT, 'node_modules/.bin/svelte-kit'), ['sync'], ROOT);
	const { runnerImport } = await import('vite');
	const load = async (/** @type {string} */ path) =>
		(await runnerImport(join(ROOT, path), { configFile: false, root: ROOT })).module;
	const { parseStarterSlug } = await load('src/lib/starter/settings.ts');
	const { buildStarterItem, shellFiles } = await load('src/lib/starter/install.ts');
	const { fluidHoverClosure } = await import('./registry-urls.mjs');
	const hover = starter.startsWith('standard/') ? 'standard' : 'fluid';
	const parsed = parseStarterSlug(starter.replace(/^standard\//, ''));
	if (!parsed.ok) fail(parsed.error);
	const manifest = JSON.parse(readFileSync(join(ROOT, 'registry.json'), 'utf8'));
	const shell = shellFiles(
		JSON.parse(
			readFileSync(
				join(served, 'r', hover === 'standard' ? 'standard' : '', 'sidebar-app.json'),
				'utf8',
			),
		),
	);
	const item = buildStarterItem(parsed.settings, manifest.items, shell, {
		site: `http://${registryHost}`,
		hover,
		closure: fluidHoverClosure(manifest.items),
	});
	mkdirSync(dirname(join(served, 'r', `${starterPath}.json`)), { recursive: true });
	writeFileSync(join(served, 'r', `${starterPath}.json`), `${JSON.stringify(item, null, '\t')}\n`);
}

const proxy = http.createServer((req, res) => {
	const url = new URL(req.url);
	if (url.host !== registryHost) return res.writeHead(403).end();
	http.get(url, (up) => {
		res.writeHead(up.statusCode ?? 502, up.headers);
		up.pipe(res);
	});
});
proxy.on('connect', (req, socket) => {
	if (req.url !== registryHost) return socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
	const up = net.connect(registryPort, '127.0.0.1', () => {
		socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
		up.pipe(socket);
		socket.pipe(up);
	});
	up.on('error', () => socket.destroy());
});
const proxyPort = await listen(proxy);

function listen(server) {
	return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server.address().port)));
}

// --- a fresh app --------------------------------------------------------------------------------

const ours = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const pin = (name) => ours.devDependencies[name] ?? ours.dependencies[name];
const app = mkdtempSync(join(tmpdir(), `ff-install-kit${kit}-`));
const alias = kit === '2' ? '$lib' : '#lib';
const files = {
	'src/app.html':
		'<!doctype html>\n<html lang="en">\n\t<head>\n\t\t<meta charset="utf-8" />\n\t\t%sveltekit.head%\n\t</head>\n\t<body>%sveltekit.body%</body>\n</html>\n',
	'src/app.css': '@import "tailwindcss";\n',
	// As `sv create` leaves it. SvelteKit 2 only writes the `$lib` alias when src/lib exists.
	'src/lib/index.ts':
		'// place files you want to import through the `$lib` alias in this folder.\n',
	'src/routes/+layout.ts': 'export const prerender = true;\n',
	'src/routes/+layout.svelte':
		'<script lang="ts">\n\timport \'../app.css\';\n\tlet { children } = $props();\n</script>\n\n{@render children()}\n',
	'components.json': JSON.stringify(
		{
			$schema: 'https://shadcn-svelte.com/schema.json',
			tailwind: { css: 'src/app.css', baseColor: 'neutral' },
			aliases: {
				lib: alias,
				utils: `${alias}/utils`,
				components: `${alias}/components`,
				ui: `${alias}/components/ui`,
				hooks: `${alias}/hooks`,
			},
			typescript: true,
			registry: `http://${registryHost}/r`,
		},
		null,
		'\t',
	),
};
const page = {
	button: [
		`import { Button } from '${alias}/components/ui/button/index.js';`,
		`<Button shortcut="⌘↵">Save</Button>\n<Button render="a" href="#top" variant="secondary">Docs</Button>\n<Button loading>Saving</Button>`,
	],
	dropdown: [
		`import * as M from '${alias}/components/ui/dropdown/index.js';\n\timport { MenuItem } from '${alias}/components/ui/menu-item/index.js';`,
		`<M.DropdownMenu>\n\t<M.DropdownTrigger>Menu</M.DropdownTrigger>\n\t<M.DropdownContent checkedIndex={0}>\n\t\t<M.DropdownLabel>Sort</M.DropdownLabel>\n\t\t<MenuItem index={0} label="Name" checked />\n\t\t<MenuItem index={1} label="Date" checked={false} />\n\t\t<M.DropdownSeparator />\n\t\t<M.DropdownSub>\n\t\t\t<M.DropdownSubTrigger index={2} label="More" />\n\t\t\t<M.DropdownSubContent>\n\t\t\t\t<MenuItem index={0} label="Archive" />\n\t\t\t</M.DropdownSubContent>\n\t\t</M.DropdownSub>\n\t</M.DropdownContent>\n</M.DropdownMenu>`,
	],
	'ask-user-questions': [
		`import { AskUserQuestions } from '${alias}/components/ui/ask-user-questions/index.js';`,
		`<AskUserQuestions questions={[{ title: 'Role?', options: [{ title: 'Designer' }, { title: 'Engineer' }], allowOther: true }, { title: 'Stack?', multiSelect: true, options: [{ title: 'Svelte' }, { title: 'React' }] }, { title: 'Name?', freeText: true }]} />`,
	],
	dialog: [
		`import * as D from '${alias}/components/ui/dialog/index.js';`,
		`<D.Dialog>\n\t<D.DialogTrigger>Open</D.DialogTrigger>\n\t<D.DialogContent>\n\t\t<D.DialogHeader>\n\t\t\t<D.DialogTitle>Title</D.DialogTitle>\n\t\t\t<D.DialogDescription>Body</D.DialogDescription>\n\t\t</D.DialogHeader>\n\t\t<D.DialogFooter><D.DialogClose>Close</D.DialogClose></D.DialogFooter>\n\t</D.DialogContent>\n</D.Dialog>`,
	],
};
const used = items.map((item) => item.replace(/^standard\//, '')).filter((item) => page[item]);
files['src/routes/+page.svelte'] =
	`<script lang="ts">\n${used.map((item) => `\t${page[item][0]}`).join('\n')}\n</script>\n\n` +
	`${used.map((item) => page[item][1]).join('\n')}\n`;
if (starter) {
	// As `sv create --template minimal --add tailwindcss` lays an app out today: the stylesheet
	// beside the root layout, a favicon in $lib/assets. The starter replaces the layout, the page
	// and app.html.
	delete files['src/app.css'];
	files['src/routes/layout.css'] = "@import 'tailwindcss';\n";
	files['src/lib/assets/favicon.svg'] =
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>\n';
	files['src/routes/+layout.svelte'] =
		'<script lang="ts">\n\timport \'./layout.css\';\n\timport favicon from \'#lib/assets/favicon.svg\';\n\n\tlet { children } = $props();\n</script>\n\n<svelte:head>\n\t<link rel="icon" href={favicon} />\n</svelte:head>\n\n{@render children()}\n';
	const config = JSON.parse(files['components.json']);
	config.tailwind.css = 'src/routes/layout.css';
	files['components.json'] = JSON.stringify(config, null, '\t');
}

const devDependencies =
	kit === '2'
		? {
				'@sveltejs/kit': '^2',
				'@sveltejs/adapter-static': '^3',
				'@sveltejs/vite-plugin-svelte': '^6',
				vite: '^7',
				typescript: '^5',
			}
		: {
				'@sveltejs/kit': pin('@sveltejs/kit'),
				'@sveltejs/adapter-static': '^3',
				'@sveltejs/vite-plugin-svelte': pin('@sveltejs/vite-plugin-svelte'),
				vite: pin('vite'),
				typescript: pin('typescript'),
			};
Object.assign(devDependencies, {
	svelte: pin('svelte'),
	'svelte-check': pin('svelte-check'),
	tailwindcss: pin('tailwindcss'),
	'@tailwindcss/vite': pin('@tailwindcss/vite'),
	'@types/node': pin('@types/node'),
	// What `shadcn-svelte init` installs; the CLI's stylesheet import needs it.
	'shadcn-svelte': pin('shadcn-svelte'),
});
files['package.json'] = JSON.stringify(
	{
		name: 'install-test',
		private: true,
		type: 'module',
		...(kit === '2' ? {} : { imports: { '#lib/*': './src/lib/*' } }),
		scripts: {
			build: 'vite build',
			check: `${kit === '2' ? 'svelte-kit sync && ' : ''}svelte-check --tsconfig ./tsconfig.json --fail-on-warnings`,
		},
		devDependencies,
	},
	null,
	'\t',
);
if (kit === '2') {
	files['svelte.config.js'] =
		"import adapter from '@sveltejs/adapter-static';\nimport { vitePreprocess } from '@sveltejs/vite-plugin-svelte';\n\nexport default { preprocess: vitePreprocess(), kit: { adapter: adapter() } };\n";
	files['vite.config.ts'] =
		"import { sveltekit } from '@sveltejs/kit/vite';\nimport tailwindcss from '@tailwindcss/vite';\nimport { defineConfig } from 'vite';\n\nexport default defineConfig({ plugins: [tailwindcss(), sveltekit()] });\n";
	// `sv create`'s tsconfig for SvelteKit 2.
	files['tsconfig.json'] = `${JSON.stringify(
		{
			extends: './.svelte-kit/tsconfig.json',
			compilerOptions: {
				allowJs: true,
				checkJs: true,
				esModuleInterop: true,
				forceConsistentCasingInFileNames: true,
				resolveJsonModule: true,
				skipLibCheck: true,
				sourceMap: true,
				strict: true,
				moduleResolution: 'bundler',
			},
		},
		null,
		'\t',
	)}\n`;
} else {
	files['vite.config.ts'] =
		"import adapter from '@sveltejs/adapter-static';\nimport { sveltekit } from '@sveltejs/kit/vite';\nimport tailwindcss from '@tailwindcss/vite';\nimport { defineConfig } from 'vite';\n\nexport default defineConfig({ plugins: [tailwindcss(), sveltekit({ adapter: adapter() })] });\n";
	files['tsconfig.json'] =
		'{ "extends": "$app/tsconfig", "compilerOptions": { "types": ["$app/types"], "strict": true }, "include": ["src"] }\n';
}
for (const [path, content] of Object.entries(files)) {
	mkdirSync(dirname(join(app, path)), { recursive: true });
	writeFileSync(join(app, path), content);
}
console.log(`install-test: SvelteKit ${kit} app at ${app}`);

// --- add, install, check, build -----------------------------------------------------------------

try {
	await run('pnpm', ['install', '--no-frozen-lockfile'], app);
	// SvelteKit 2 writes its `$lib` alias into .svelte-kit/tsconfig.json, which the CLI checks
	// components.json against.
	if (kit === '2') await run('pnpm', ['exec', 'svelte-kit', 'sync'], app);
	const cli = join(ROOT, 'node_modules/.bin/shadcn-svelte');
	const urls = starter
		? [`http://${registryHost}/r/${starterPath}.json`]
		: items.map((item) => `http://${registryHost}/r/${item}.json`);
	await run(
		cli,
		[
			'add',
			...urls,
			'--yes',
			'--overwrite',
			'--no-deps-install',
			'--proxy',
			`http://127.0.0.1:${proxyPort}`,
		],
		app,
	);
	await run('pnpm', ['install', '--no-frozen-lockfile'], app);
	await run('pnpm', ['check'], app);
	await run('pnpm', ['build'], app);
	console.log(
		`\ninstall-test: ${starter ? `starter ${starter}` : items.join(', ')} installed, checked and built (SvelteKit ${kit})`,
	);
} finally {
	registry.close();
	proxy.close();
}
