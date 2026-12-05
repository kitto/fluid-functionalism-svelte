// Ported from mickadesign/fluid-functionalism app/sitemap.ts @ 6c7bfa59
// Svelte: src/routes/sitemap.xml/+server.ts serves this, prerendered, as the XML Next's
// MetadataRoute.Sitemap renders. The pages come from the route files Vite sees (`+page.svelte`),
// where upstream walks app/ for page.tsx; folders with a [param], (group) or leading _ are left
// out, as upstream skips them.
import { UNLISTED_SLUGS } from '#lib/docs/components.js';
import { SITE } from '#lib/docs/install-brief.js';

const SITE_URL = SITE;

// Internal/dev-only routes, plus noindex pages, kept out of the sitemap.
// Svelte: /probe holds the visual check's fixtures; upstream's /compare-bases, /slider, /table,
// /concepts and /stars are not ported.
const EXCLUDE = [
	'/demo',
	'/probe',
	// Live but not launched yet (see UNLISTED_SLUGS).
	...[...UNLISTED_SLUGS].map((slug) => `/docs/${slug}`),
];

/** Every page route, from the paths of the `+page.svelte` files under src/routes. */
export function collectRoutes(files: readonly string[]): string[] {
	const routes: string[] = [];
	for (const file of files) {
		const segments = file
			.replace(/^\/src\/routes/, '')
			.split('/')
			.slice(1, -1);
		if (segments.some((s) => s.startsWith('_') || s.startsWith('(') || s.includes('['))) continue;
		routes.push(segments.length ? `/${segments.join('/')}` : '/');
	}
	return routes.sort();
}

export function sitemap(files: readonly string[], lastModified = new Date()): string {
	const routes = collectRoutes(files).filter(
		(route) => !EXCLUDE.some((prefix) => route === prefix || route.startsWith(`${prefix}/`)),
	);
	const urls = routes.map((route) =>
		[
			'<url>',
			`<loc>${SITE_URL}${route}</loc>`,
			`<lastmod>${lastModified.toISOString()}</lastmod>`,
			`<changefreq>${route.startsWith('/docs') ? 'weekly' : 'monthly'}</changefreq>`,
			`<priority>${route === '/' ? 1 : route.startsWith('/docs') ? 0.8 : 0.5}</priority>`,
			'</url>',
		].join('\n'),
	);
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...urls,
		'</urlset>',
		'',
	].join('\n');
}
