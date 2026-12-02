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
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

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
