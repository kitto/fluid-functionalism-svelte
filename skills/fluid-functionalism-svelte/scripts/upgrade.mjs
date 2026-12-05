#!/usr/bin/env node
// @ts-nocheck: a standalone Node script the skill ships, checked by its tests, not the app types.
// Ported from mickadesign/fluid-functionalism skills/fluid-functionalism/scripts/upgrade.mjs @ 033f95e7
// Svelte: the registry is this port's site's /r (`--site` points at another deploy). One flavor, so
// no flavor matching. Files match registry files by type and install path (`button/button.svelte`
// in the ui directory), and shadcn-svelte's `$UTILS$`/`$LIB$`/`$HOOKS$`/`$COMPONENTS$`
// placeholders, rewritten to the project's aliases on install, are compared by last segment.
//
// Upgrade check: compares every installed Fluid Functionalism file with the
// item the registry ships today and says which ones differ. It writes
// nothing; the agent reads the differences, the changelog, and the user's
// edits, then decides what to re-install.
//
//   node <skill>/scripts/upgrade.mjs [app-dir]              # the report
//   node <skill>/scripts/upgrade.mjs [app-dir] --diff select # one file's diff (item or path)
//   node <skill>/scripts/upgrade.mjs [app-dir] --json
//   --site <url>             another deploy of the docs site (a preview), its registry at <url>/r
//   --registry <url or dir>  compare with a registry directory or URL instead (tests, mirrors)
//
// The CLI rewrites imports to the project's aliases when it installs, so
// specifiers are compared by their last segment only, without an extension.
// A difference can be the registry moving on or a local edit; the script
// can't tell which, and says so. The changelog can.
import { readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readStack } from './stack.mjs';

export const SITE = 'https://fluidfunctionalismsvelte.com';
export const REGISTRY = `${SITE}/r`;

const isRemote = (registry) => /^https?:\/\//.test(registry);

/** Where each registry file type installs, by components.json alias. */
const TYPE_KIND = {
	'registry:ui': 'ui',
	'registry:lib': 'lib',
	'registry:hook': 'hooks',
	'registry:component': 'components',
	'registry:block': 'components',
};

async function readJson(registry, path) {
	if (isRemote(registry)) {
		const res = await fetch(`${registry}/${path}`, { signal: AbortSignal.timeout(15_000) });
		if (res.status === 404) return null;
		if (!res.ok) throw new Error(`${registry}/${path}: HTTP ${res.status}`);
		return res.json();
	}
	try {
		return JSON.parse(readFileSync(join(registry, path), 'utf8'));
	} catch (error) {
		if (error.code === 'ENOENT') return null;
		throw error;
	}
}

/** A file's text with what an install legitimately changes taken out: line
 *  endings, trailing spaces, and the alias part of import specifiers (the
 *  registry's `$LIB$/omit.js` and the project's `$lib/omit.js` both read
 *  `omit`). */
export function normalize(text) {
	return text
		.replace(/\r\n?/g, '\n')
		.replace(/((?:from|import)\s*\(?\s*)(["'])([^"']+)\2/g, (_, lead, quote, spec) =>
			/^(\$[A-Z]+\$|\$lib\b|#lib\b|@\/|~\/|\.{1,2}\/)/.test(spec)
				? `${lead}${quote}${spec
						.replace(/^\$UTILS\$/, 'utils')
						.split('/')
						.pop()
						.replace(/\.(js|ts)$/, '')}${quote}`
				: `${lead}${quote}${spec}${quote}`,
		)
		.split('\n')
		.map((line) => line.trimEnd())
		.join('\n')
		.trim();
}

/** Line diff from `a` to `b`: ["=" | "-" | "+", line] pairs, by longest
 *  common subsequence. Files here run to a couple of thousand lines, which
 *  a 16-bit table holds comfortably. */
export function diffLines(a, b) {
	const n = a.length;
	const m = b.length;
	const w = m + 1;
	const table = new Uint16Array((n + 1) * w);
	for (let i = n - 1; i >= 0; i--)
		for (let j = m - 1; j >= 0; j--)
			table[i * w + j] =
				a[i] === b[j]
					? table[(i + 1) * w + j + 1] + 1
					: Math.max(table[(i + 1) * w + j], table[i * w + j + 1]);
	const ops = [];
	let i = 0;
	let j = 0;
	while (i < n && j < m) {
		if (a[i] === b[j]) {
			ops.push(['=', a[i++]]);
			j++;
		} else if (table[(i + 1) * w + j] >= table[i * w + j + 1]) ops.push(['-', a[i++]]);
		else ops.push(['+', b[j++]]);
	}
	while (i < n) ops.push(['-', a[i++]]);
	while (j < m) ops.push(['+', b[j++]]);
	return ops;
}

/** The ops as a readable diff: changed lines with 3 lines of context. */
export function formatDiff(ops) {
	const keep = new Set();
	ops.forEach(([op], k) => {
		if (op !== '=') for (let c = k - 3; c <= k + 3; c++) keep.add(c);
	});
	const out = [];
	let skipped = false;
	ops.forEach(([op, line], k) => {
		if (!keep.has(k)) {
			skipped = true;
			return;
		}
		if (skipped) out.push('@@');
		skipped = false;
		out.push(`${op === '=' ? ' ' : op} ${line}`);
	});
	return out.join('\n');
}

/** The item names an item's registryDependencies point at: `utils`, or the
 *  last segment of a URL (`./springs.json` is `springs`). */
function dependencyNames(item) {
	return (item.registryDependencies ?? []).map((dep) =>
		dep
			.split('/')
			.pop()
			.replace(/\.json$/, ''),
	);
}

const matches = (file, installed) =>
	TYPE_KIND[file.type] === installed.kind && file.target === installed.target;

/** Compares every installed FF file with the registry. */
export async function checkUpgrade(input = '.', { registry = REGISTRY } = {}) {
	const stack = readStack(input);
	const index = await readJson(registry, 'index.json');
	// Without the index no file can be matched to its item, and every one
	// would read as "leave it alone": fail instead of reporting that.
	const list = Array.isArray(index) ? index : index?.items;
	if (!list)
		throw new Error(`${registry}/index.json: no registry index to match installed files against.`);
	const items = new Map();
	const fetchItem = async (url) => {
		if (!items.has(url)) items.set(url, await readJson(registry, url));
		return items.get(url);
	};
	// The item that ships a file: the one named like its folder first (an item
	// served at <name>.json), then every item in the index.
	const owner = async (installed) => {
		const first = await fetchItem(`${installed.item}.json`);
		if (first?.files?.some((f) => matches(f, installed)))
			return { item: first, url: `${installed.item}.json` };
		for (const entry of list) {
			const url = entry.relativeUrl ?? `${entry.name}.json`;
			const item = await fetchItem(url);
			if (item?.files?.some((f) => matches(f, installed))) return { item, url };
		}
		return null;
	};

	const files = [...(stack.installed.files ?? [])].sort(
		(a, b) => a.item.localeCompare(b.item) || a.path.localeCompare(b.path),
	);
	const results = [];
	for (const installed of files) {
		const { item: name, path } = installed;
		const found = await owner(installed);
		const file = found?.item.files.find((f) => matches(f, installed));
		if (!file?.content) {
			results.push({ name, path, status: 'unmatched' });
			continue;
		}
		const url = `${registry}/${found.url}`;
		const local = normalize(readFileSync(join(stack.root, path), 'utf8'));
		const upstream = normalize(file.content);
		if (local === upstream) {
			results.push({ name, path, item: found.item.name, url, status: 'current' });
			continue;
		}
		const ops = diffLines(local.split('\n'), upstream.split('\n'));
		results.push({
			name,
			path,
			item: found.item.name,
			url,
			dependencies: dependencyNames(found.item),
			status: 'differs',
			removed: ops.filter(([op]) => op === '-').length,
			added: ops.filter(([op]) => op === '+').length,
			diff: formatDiff(ops),
		});
	}
	return {
		root: stack.root,
		registry,
		changelog: isRemote(registry) ? registry.replace(/\/r\/?$/, '/changelog') : null,
		results,
	};
}

function report(check) {
	const by = (status) => check.results.filter((r) => r.status === status);
	const current = by('current');
	const differs = by('differs');
	const unmatched = by('unmatched');
	const unique = (list) => [...new Set(list)];
	// One line per item, never one command for all: each re-install is a
	// decision, and --overwrite also rewrites the item's dependencies.
	const reinstall = [...new Map(differs.map((r) => [r.url, r])).values()];
	const installedNames = new Set(check.results.map((r) => r.name));
	const lines = [
		`Fluid Functionalism for Svelte upgrade check: ${check.root}`,
		`Compared with ${check.registry}. Nothing is written.`,
		'',
		`CURRENT   ${current.length ? unique(current.map((r) => r.name)).join(', ') : 'none'}`,
	];
	if (differs.length) {
		lines.push(
			`DIFFERS   ${differs.length} file${differs.length === 1 ? '' : 's'}, local on the - side, registry on the +:`,
		);
		for (const r of differs)
			lines.push(`          ${r.path}  (-${r.removed} +${r.added})  from ${r.item}`);
	} else lines.push('DIFFERS   none: every installed file matches the registry');
	if (unmatched.length)
		lines.push(
			`UNMATCHED ${unmatched.map((r) => r.path).join(', ')}: no registry item ships a file there; leave these alone`,
		);
	if (differs.length) {
		lines.push(
			'',
			`CHANGELOG ${check.changelog ?? `${SITE}/changelog`}: read the entries for each DIFFERS item, breaking changes first. A difference the changelog explains is the registry moving on; one it doesn't is a local edit to keep or ask about.`,
			'NEXT      node <skill>/scripts/upgrade.mjs [dir] --diff <item or path> shows one difference.',
			"          Re-install only the items that should take the registry's version, one at a time. Leave out one whose difference is a local edit to keep.",
		);
		for (const r of reinstall) {
			const also = r.dependencies.filter((d) => installedNames.has(d));
			lines.push(
				`          ${r.item}: npx shadcn-svelte@latest add ${r.url} --overwrite${also.length ? `  (also rewrites ${also.join(', ')})` : ''}`,
			);
		}
		lines.push(
			"          --overwrite rewrites each item's registry dependencies too ($lib/utils.ts included): check the ones named for local edits first, then run this check again.",
		);
	}
	return lines.join('\n');
}

/** Whether Node was started on this file (through a symlinked skill folder
 *  too; see the same guard in stack.mjs). */
function isMain() {
	try {
		return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
	} catch {
		return false;
	}
}

if (process.argv[1] && isMain()) {
	const args = process.argv.slice(2);
	const valued = ['--registry', '--diff', '--site'];
	const option = (flag) => {
		const at = args.indexOf(flag);
		return at === -1 ? undefined : args[at + 1];
	};
	const site = option('--site');
	const registryArg = option('--registry');
	const diffName = option('--diff');
	const dir = args.find((a, k) => !a.startsWith('--') && !valued.includes(args[k - 1])) ?? '.';
	const registry = registryArg
		? isRemote(registryArg)
			? registryArg.replace(/\/$/, '')
			: resolve(registryArg)
		: site
			? `${site.replace(/\/$/, '')}/r`
			: REGISTRY;
	try {
		const check = await checkUpgrade(dir, { registry });
		if (args.includes('--json')) console.log(JSON.stringify(check, null, 2));
		else if (diffName) {
			// By item, or by path when an item has several files.
			const hits = check.results.filter((x) => x.name === diffName || x.path === diffName);
			if (!hits.length)
				throw new Error(`${diffName} is not an installed Fluid Functionalism file here.`);
			console.log(
				hits
					.map((r) =>
						r.status === 'differs'
							? `${r.path} (-) against ${r.url} (+)\n\n${r.diff}`
							: `${r.path}: ${r.status}`,
					)
					.join('\n\n'),
			);
		} else console.log(report(check));
	} catch (error) {
		console.error(error.message);
		process.exit(1);
	}
}
