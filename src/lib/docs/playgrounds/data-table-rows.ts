// Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/data-table-rows.ts @ 033f95e7
// Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/data-table.tsx @ 6c7bfa59 (formatDay, PRIMITIVE_COLOR)
// Ported from mickadesign/fluid-functionalism lib/preset/data-table-options.ts @ 033f95e7 (TAGS, dataTableTagsFor)
// The DataTable rows: the library describing itself, one row per component.
// Svelte: only the home tile reads them (the playground is out of v1). This port ships the Base
// UI flavor alone, so a component on primitives reads "Base UI" where upstream's reads
// "Radix + Base UI".
import { demoToday } from '#lib/demo-today.js';
import { componentList } from '../components.js';
import { API_REFERENCE } from '../api/index.js';
import { DUAL_FLAVOR_SLUGS, FLUID_HOVER_SLUGS } from '../install-prompt.js';

/** The day each component first landed in the repo (its first registry
 *  file in git history). Snapshot: add a row when a component ships. */
export const ADDED: Record<string, string> = {
	accordion: '2026-02-27',
	'ask-user-questions': '2026-05-16',
	badge: '2026-03-09',
	banner: '2026-09-29',
	breadcrumb: '2026-11-08',
	button: '2026-02-16',
	calendar: '2026-10-19',
	card: '2026-07-20',
	'carousel-dots': '2026-09-25',
	'chat-message': '2026-05-28',
	checkbox: '2026-11-04',
	'checkbox-group': '2026-02-16',
	'code-block': '2026-11-14',
	'color-picker': '2026-04-24',
	combobox: '2026-09-06',
	'command-menu': '2026-09-08',
	'context-menu': '2026-11-10',
	'data-table': '2026-11-08',
	'date-picker': '2026-10-19',
	dialog: '2026-02-16',
	dropdown: '2026-02-16',
	field: '2026-11-04',
	input: '2026-11-04',
	'input-copy': '2026-04-03',
	'input-group': '2026-02-16',
	'input-message': '2026-05-16',
	'radio-group': '2026-02-16',
	select: '2026-03-09',
	sidebar: '2026-08-17',
	slider: '2026-03-06',
	switch: '2026-02-16',
	table: '2026-02-16',
	tabs: '2026-04-05',
	textarea: '2026-11-04',
	'thinking-indicator': '2026-02-16',
	'thinking-steps': '2026-04-08',
	tooltip: '2026-03-06',
};

/** Built on the primitives through other parts (lib/dual-flavor-slugs.mjs upstream): the same
 *  tag as a component with a file per flavor. */
const FLAVORED_SINGLE_SOURCE_SLUGS = [
	'ask-user-questions',
	'banner',
	'breadcrumb',
	'calendar',
	'code-block',
	'color-picker',
	'command-menu',
	'confirmation',
	'context-menu',
	'data-table',
	'dialog-sidebar',
	'input-copy',
	'input-message',
	'queued-stack',
	'sidebar-app',
	'sidebar-inset-topbar',
	'sidebar-search-field',
	'sidebar-user-footer',
	'sidebar-workspace-header',
];

const TAGS: Record<string, readonly string[]> = {
	accordion: ['Layout'],
	'ask-user-questions': ['Form'],
	badge: ['Data'],
	banner: ['Feedback'],
	breadcrumb: ['Navigation'],
	button: ['Form'],
	calendar: ['Form', 'Data'],
	card: ['Layout'],
	'carousel-dots': ['Navigation'],
	'chat-message': ['Data'],
	checkbox: ['Form'],
	'checkbox-group': ['Form'],
	'color-picker': ['Form', 'Overlay'],
	combobox: ['Form', 'Overlay'],
	'command-menu': ['Navigation', 'Overlay'],
	'data-table': ['Data'],
	'date-picker': ['Form', 'Overlay'],
	dialog: ['Overlay'],
	dropdown: ['Overlay'],
	field: ['Form'],
	input: ['Form'],
	'input-copy': ['Form'],
	'input-group': ['Form'],
	'input-message': ['Form'],
	'radio-group': ['Form'],
	select: ['Form', 'Overlay'],
	sidebar: ['Navigation', 'Layout'],
	slider: ['Form'],
	switch: ['Form'],
	table: ['Data'],
	tabs: ['Navigation'],
	textarea: ['Form'],
	'thinking-indicator': ['Feedback'],
	'thinking-steps': ['Feedback'],
	tooltip: ['Overlay'],
};

export function dataTableTagsFor(slug: string): string[] {
	return [...(TAGS[slug] ?? [])];
}

type Primitives = 'Base UI' | 'None';

export type ComponentRow = {
	slug: string;
	name: string;
	summary: string;
	website: string;
	primitives: Primitives;
	props: number;
	fluidHover: boolean;
	added: string;
	tags: string[];
	/** The component's parts (its API tables), with sub-rows on. */
	subRows?: ComponentRow[];
};

const dual = new Set<string>(DUAL_FLAVOR_SLUGS);
// Built on both primitives through other parts: the same tag as a
// component with a file per flavor.
const flavoredSingle = new Set<string>(FLAVORED_SINGLE_SOURCE_SLUGS);
const fluid = new Set<string>(FLUID_HOVER_SLUGS);

export function buildRows(): ComponentRow[] {
	return componentList.map(({ slug, name, description }) => ({
		slug,
		name,
		// No em dash in the table (the house style): the catalog's older
		// descriptions still carry a few.
		summary: description.replace(/\s—\s/g, ': '),
		website: `fluidfunctionalism.com/docs/${slug}`,
		primitives: dual.has(slug) || flavoredSingle.has(slug) ? 'Base UI' : 'None',
		props: (API_REFERENCE[slug] ?? []).reduce((sum, table) => sum + table.props.length, 0),
		fluidHover: fluid.has(slug),
		added: ADDED[slug] ?? '',
		tags: dataTableTagsFor(slug),
		subRows: partsOf(slug, name),
	}));
}

/** A component's parts, from the same API tables the docs render: one row
 *  per table (DropdownMenu, DropdownTrigger…), when it has more than one. */
function partsOf(slug: string, name: string): ComponentRow[] | undefined {
	const tables = API_REFERENCE[slug] ?? [];
	if (tables.length < 2) return undefined;
	const fluidHover = fluid.has(slug);
	const primitives: Primitives = dual.has(slug) || flavoredSingle.has(slug) ? 'Base UI' : 'None';
	return tables.map((t) => ({
		slug: `${slug}/${t.title}`,
		name: t.title,
		summary: `Part of ${name}.`,
		website: `fluidfunctionalism.com/docs/${slug}`,
		primitives,
		props: t.props.length,
		fluidHover,
		added: ADDED[slug] ?? '',
		tags: [],
	}));
}

// Formatted by hand, not with the viewer's time zone: an ISO day read as a
// local Date can land on the previous day and break hydration. The date
// editor's own format (Wed Nov 4, the year only outside this one), so a
// date reads the same whether its cell can be edited or not.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function formatDay(iso: string) {
	if (!iso) return '';
	const [y, m, d] = iso.split('-').map(Number);
	const day = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
	const year = y === demoToday().getFullYear() ? '' : `, ${y}`;
	return `${day} ${MONTHS[m - 1]} ${d}${year}`;
}

export const PRIMITIVE_COLOR = { 'Base UI': 'blue', None: 'gray' } as const;
