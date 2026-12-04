// Ported from mickadesign/fluid-functionalism app/components/site-command-menu.tsx @ 6c7bfa59 (data)
// Svelte: the rows' data and helpers; the menu is site-command-menu.svelte.
// What this port leaves out for now, each waiting on a part it doesn't have yet: the Demo and
// Compare pages, the Hover rows (the site's lists can't switch hover modes yet), the Radix
// primitive row (not ported), and New/Updated marks (the changelog's release marks).
import type { CommandMenuItemData } from '#lib/components/ui/command-menu/index.js';
import type { IconComponent, IconName } from '#lib/icon-context/index.js';
import type { ShapeVariant } from '#lib/shape-context/index.js';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { Base } from '#lib/base-context.svelte.js';
import { ACCENT_ORDER, accentCss } from '#lib/accent.js';
import type { Theme } from './theme-context.svelte.js';
import { navComponents, navSystems } from '#lib/docs/nav.js';
import AccentSwatch from './accent-swatch.svelte';

// ---------------------------------------------------------------------------
// The site's own command menu: ⌘K anywhere. Every page, every setting the
// right panel offers, and a few actions, in one field. The command menu
// component, dogfooded, with its tabs narrowing the 40-odd rows and the
// last pages visited listed first.
// ---------------------------------------------------------------------------

// Svelte: this port's repository.
export const GITHUB_URL = 'https://github.com/kitto/fluid-functionalism-svelte';
const RECENT_KEY = 'ff:command-menu-recent';
const RECENT_MAX = 3;

export type Kind = 'page' | 'setting' | 'action';

/** A row plus what tab it belongs to. */
export interface SiteItem extends CommandMenuItemData {
	kind: Kind;
}

export const TABS = [
	{ value: 'all', label: 'All' },
	{ value: 'page', label: 'Pages' },
	{ value: 'setting', label: 'Settings' },
	{ value: 'action', label: 'Actions' },
];

export const PAGES: { href: string; label: string; icon: IconName; keywords: string[] }[] = [
	{ href: '/', label: 'Showcase', icon: 'home', keywords: ['home', 'bento', 'gallery'] },
	{
		href: '/docs',
		label: 'Introduction',
		icon: 'square-library',
		keywords: ['docs', 'getting started', 'install'],
	},
	{
		href: '/changelog',
		label: 'Changelog',
		icon: 'clock',
		keywords: ['releases', "what's new", 'updates', 'breaking'],
	},
];

// Svelte: the pages this site has (nav.ts), in the sidebar's order.
export const PAGE_ORDER = [
	'/',
	'/docs',
	'/changelog',
	...navSystems.map((s) => `/docs/${s.slug}`),
	...navComponents.map((c) => `/docs/${c.slug}`),
];

export const THEMES: { value: Theme; label: string; icon: IconName }[] = [
	{ value: 'system', label: 'Follow system', icon: 'monitor' },
	{ value: 'light', label: 'Light', icon: 'sun' },
	{ value: 'dark', label: 'Dark', icon: 'moon' },
];
export const SHAPES: { value: ShapeVariant; label: string; icon: IconName }[] = [
	{ value: 'sharp', label: 'Sharp', icon: 'square' },
	{ value: 'rounded', label: 'Rounded', icon: 'rectangle-horizontal' },
	{ value: 'pill', label: 'Pill', icon: 'circle' },
];

/** Svelte: a component function that draws AccentSwatch with the icon slot's props. */
function accentSwatch(color: string): IconComponent {
	return function AccentSwatchIcon(internals, props) {
		return AccentSwatch(internals, {
			color,
			get size() {
				return props.size;
			},
			get class() {
				return props.class;
			},
		});
	};
}
export const ACCENT_SWATCHES = Object.fromEntries(
	ACCENT_ORDER.map((a) => [a, accentSwatch(accentCss(a, null))]),
) as Record<(typeof ACCENT_ORDER)[number], IconComponent>;
export const SIZES: { value: SizeVariant; label: string }[] = [
	{ value: 'default', label: 'Default' },
	{ value: 'compact', label: 'Compact' },
];
// Svelte: Base UI is the one primitive this port has.
export const BASES: { value: Base; label: string }[] = [{ value: 'base', label: 'Base UI' }];

export function readRecent(): string[] {
	try {
		const raw = localStorage.getItem(RECENT_KEY);
		const list = raw ? (JSON.parse(raw) as unknown) : [];
		return Array.isArray(list) ? list.filter((v): v is string => typeof v === 'string') : [];
	} catch {
		return [];
	}
}

export function writeRecent(list: string[]) {
	try {
		localStorage.setItem(RECENT_KEY, JSON.stringify(list));
	} catch {
		// Private mode, quota: the suggestions just stay empty.
	}
}

export { RECENT_MAX };
