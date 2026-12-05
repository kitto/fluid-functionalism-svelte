// Svelte: the file upstream's app/robots.ts renders; see src/lib/site/robots.ts.
import { robots } from '#lib/site/robots.js';

export const prerender = true;

export const GET = () =>
	new Response(robots(), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
