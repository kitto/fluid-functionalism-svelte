// Svelte: the sitemap upstream's app/sitemap.ts renders; see src/lib/site/sitemap.ts.
import { sitemap } from '#lib/site/sitemap.js';

export const prerender = true;

const PAGES = Object.keys(import.meta.glob('/src/routes/**/+page.svelte'));

export const GET = () =>
	new Response(sitemap(PAGES), { headers: { 'content-type': 'application/xml' } });
