#!/usr/bin/env node
// Post-build step for the registry, after `shadcn-svelte registry build` writes static/r.
// Ported in spirit from upstream's scripts/postbuild-registry.mjs @ 1f71664; see DIVERGENCES.md.
//
// 1. Rewrites `registryDependencies` on our own items to relative URLs. shadcn-svelte resolves a
//    plain name against its own registry, where `utils` is a different item, and it resolves
//    `./name.json` against the URL of the item that names it. Relative URLs also mean the build
//    does not depend on the domain it is deployed to.
// 2. Writes the Base UI flavor under `base/`, as upstream does: `r/base/<name>.json` for every
//    item whose upstream name ends in `-base`, under its upstream URL name. Only the Base UI
//    flavor is ported, so the flat `r/<name>.json` serves it too.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fluidHoverClosure } from './registry-urls.mjs';

const OUT = 'static/r';
const registry = JSON.parse(readFileSync('registry.json', 'utf8'));
const own = new Set(registry.items.map((/** @type {{ name: string }} */ item) => item.name));

/** The URL name an item is served under: upstream's `button-base` is `button`. */
const urlName = (/** @type {string} */ name) => name.replace(/-base$/, '');

/**
 * @param {string} dep
 * @param {string} prefix path from the item's folder back to static/r
 */
function rewrite(dep, prefix) {
	// Upstream names the flavored dependency by its Radix name (`button`); ours is `button-base`.
	if (!own.has(dep) && !own.has(`${dep}-base`)) return dep;
	return `${prefix}${urlName(dep)}.json`;
}

mkdirSync(join(OUT, 'base'), { recursive: true });
for (const file of readdirSync(OUT)) {
	if (!file.endsWith('.json') || file === 'index.json') continue;
	const path = join(OUT, file);
	const item = JSON.parse(readFileSync(path, 'utf8'));
	// Only the payloads shadcn wrote: `dropdown.json` written from `dropdown-base.json` (this run or
	// an earlier one) already has its URLs rewritten.
	if (file !== `${item.name}.json`) continue;
	const flat = {
		...item,
		registryDependencies: (item.registryDependencies ?? []).map((/** @type {string} */ d) =>
			rewrite(d, './'),
		),
	};
	const name = urlName(item.name);
	writeFileSync(join(OUT, `${name}.json`), `${JSON.stringify(flat, null, '\t')}\n`);
	if (name !== item.name) {
		const base = {
			...item,
			registryDependencies: (item.registryDependencies ?? []).map((/** @type {string} */ d) =>
				rewrite(d, '../'),
			),
		};
		writeFileSync(join(OUT, 'base', `${name}.json`), `${JSON.stringify(base, null, '\t')}\n`);
	}
}
console.log(`Rewrote registry dependencies in ${OUT}`);

// 3. Emits standard-hover twins, as upstream's step 5. Every item whose install pulls in fluid
//    hover gets a twin under `standard/` (`standard/<name>.json`, `standard/base/<name>.json`):
//    the same payload with its dependency URLs pointed at the standard twins, so the chain ends at
//    `standard/use-fluid-hover.json`, which the `use-fluid-hover-standard` item is served as.
//    Dependency URLs are relative here, so a dependency outside the closure climbs one more level.
const STANDARD_HOVER_ITEM = 'use-fluid-hover-standard';
const closure = fluidHoverClosure(registry.items);
const standardDir = join(OUT, 'standard');
rmSync(standardDir, { recursive: true, force: true });
/** @param {{ registryDependencies?: string[] }} item */
function pointAtStandard(item) {
	item.registryDependencies = (item.registryDependencies ?? []).map((dep) => {
		if (!dep.endsWith('.json')) return dep;
		const depName =
			dep
				.split('/')
				.pop()
				?.replace(/\.json$/, '') ?? '';
		return closure.has(depName) ? dep : `../${dep.replace(/^\.\//, '')}`;
	});
}
const hoverFile = join(OUT, `${STANDARD_HOVER_ITEM}.json`);
if (existsSync(hoverFile)) {
	mkdirSync(join(standardDir, 'base'), { recursive: true });
	const hover = JSON.parse(readFileSync(hoverFile, 'utf8'));
	hover.name = 'use-fluid-hover';
	pointAtStandard(hover);
	writeFileSync(
		join(standardDir, 'use-fluid-hover.json'),
		`${JSON.stringify(hover, null, '\t')}\n`,
	);
	rmSync(hoverFile);
	const indexFile = join(OUT, 'index.json');
	if (existsSync(indexFile)) {
		const index = JSON.parse(readFileSync(indexFile, 'utf8'));
		const list = Array.isArray(index) ? index : index.items;
		for (const entry of list ?? []) {
			if (entry.name !== STANDARD_HOVER_ITEM) continue;
			entry.name = 'standard/use-fluid-hover';
			if ('relativeUrl' in entry) entry.relativeUrl = 'standard/use-fluid-hover.json';
		}
		writeFileSync(indexFile, `${JSON.stringify(index, null, '\t')}\n`);
	}
	for (const sub of ['', 'base']) {
		const dir = sub ? join(OUT, sub) : OUT;
		for (const file of readdirSync(dir)) {
			if (!file.endsWith('.json') || file === 'index.json') continue;
			const name = file.replace(/\.json$/, '');
			if (name === 'use-fluid-hover' || !closure.has(name)) continue;
			const item = JSON.parse(readFileSync(join(dir, file), 'utf8'));
			pointAtStandard(item);
			writeFileSync(
				join(sub ? join(standardDir, sub) : standardDir, file),
				`${JSON.stringify(item, null, '\t')}\n`,
			);
		}
	}
	console.log(`Wrote standard-hover twins of ${[...closure].join(', ')}`);
}
