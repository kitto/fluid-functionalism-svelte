// Ported from mickadesign/fluid-functionalism lib/registry-urls.mjs @ 033f95e7 (fluidHoverClosure)
// Svelte: only the closure. Upstream's URL helpers serve its site's install buttons, which are not
// ported yet; our payloads use relative dependency URLs (see postbuild-registry.mjs).

/**
 * Every item whose install pulls in fluid hover: `use-fluid-hover` itself and
 * everything that depends on it, directly or through another item. Each has
 * a standard-hover payload under `r/standard/` (same path below it), whose
 * dependencies swap fluid hover for standard hover. Flavours share a name
 * here (`dropdown-base` counts as `dropdown`).
 * @param {{ name?: unknown, registryDependencies?: string[] }[]} items
 */
export function fluidHoverClosure(items) {
	/** @type {Map<string, Set<string>>} */
	const deps = new Map();
	for (const item of items) {
		if (typeof item.name !== 'string' || item.name.endsWith('-standard')) continue;
		const name = item.name.replace(/-base$/, '');
		const set = deps.get(name) ?? new Set();
		for (const dep of item.registryDependencies ?? []) set.add(dep.replace(/-base$/, ''));
		deps.set(name, set);
	}
	const closure = new Set(['use-fluid-hover']);
	let grew = true;
	while (grew) {
		grew = false;
		for (const [name, set] of deps) {
			if (closure.has(name)) continue;
			if ([...set].some((dep) => closure.has(dep))) {
				closure.add(name);
				grew = true;
			}
		}
	}
	return closure;
}
