// Ported from mickadesign/fluid-functionalism lib/starter/route.ts @ d26eb157
// Svelte: SvelteKit `+server.ts` handlers, not prerendered (a slug is any order of up to six
// words). The registry's item names come from registry.json; the app shell from the served
// sidebar-app block, read through the request's own fetch. Dependency URLs are relative, so
// the standard-hover twins differ only in where they are served (see install.ts).
import { json, type RequestHandler } from '@sveltejs/kit';
import registryManifest from '../../../registry.json';
import { fluidHoverClosure } from '../../../scripts/registry-urls.mjs';
import { parseStarterSlug } from './settings.js';
import {
	buildSetupItem,
	buildStarterItem,
	shellFiles,
	type StarterFile,
	type StarterHover,
} from './install.js';

const closure = fluidHoverClosure(registryManifest.items);

/** A slug is a stateless spelling of the settings, but the payload embeds
 *  the current registry, so it changes with every deploy: cache for an hour
 *  at the edge, not forever like a preset. */
const CACHE = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';

/** GET handler for /r/starter/[slug] and /r/setup/[slug], and their
 *  standard-hover twins under /r/standard/. */
export function starterRoute(
	kind: 'starter' | 'setup',
	hover: StarterHover = 'fluid',
): RequestHandler {
	return async ({ params, url, fetch }) => {
		const parsed = parseStarterSlug((params.slug ?? '').replace(/\.json$/, ''));
		if (!parsed.ok) {
			return json(
				{ error: parsed.error },
				{ status: 400, headers: { 'Cache-Control': 'no-store' } },
			);
		}
		const build = { site: url.origin, hover, closure };
		let item;
		if (kind === 'starter') {
			const res = await fetch(`/r/${hover === 'standard' ? 'standard/' : ''}sidebar-app.json`);
			if (!res.ok) {
				return json(
					{ error: 'The sidebar-app block, the starter app shell, is not served here.' },
					{ status: 500, headers: { 'Cache-Control': 'no-store' } },
				);
			}
			const shell = shellFiles((await res.json()) as { files?: StarterFile[] });
			item = buildStarterItem(parsed.settings, registryManifest.items, shell, build);
		} else {
			item = buildSetupItem(parsed.settings, registryManifest.items, build);
		}
		return json(item, { headers: { 'Cache-Control': CACHE } });
	};
}
