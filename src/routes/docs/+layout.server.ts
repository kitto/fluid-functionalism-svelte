// Ours: colors the page's code samples while the site prerenders, so Shiki never loads in
// the browser (upstream highlights in a worker once the reader goes for the Code tab).
import { highlightSamples } from '#lib/docs/highlight.server.js';
import type { LayoutServerLoad } from './$types';

const samples = import.meta.glob<Record<string, unknown>>('./*/code.ts');

export const load: LayoutServerLoad = async ({ route }) => {
	const slug = route.id?.split('/')[2];
	const sample = slug ? samples[`./${slug}/code.ts`] : undefined;
	return { highlighted: sample ? await highlightSamples(await sample()) : {} };
};
