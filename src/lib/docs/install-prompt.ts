// Ported from mickadesign/fluid-functionalism lib/docs/install-prompt.ts @ d26eb157 (buildInstallPrompt, buildStarterPrompt)
// Svelte: the briefs are for a SvelteKit app and install with shadcn-svelte. The doc pages'
// prompt and the starter's (the home page's and the right panel's "Copy install prompt") are
// ported; the playground's preset prompt waits for the playgrounds. One flavor, so there is no
// flavor sentence.
import { componentEntries, systemList } from './components.js';
import { PROMPT_ENTRIES, type PromptEntry } from './prompt-entries.js';
import type { HoverMode } from './site-settings.js';
import {
	googleFontHref,
	googleFontWeights,
	nearestGoogleFontWeight,
	type GoogleFont,
} from './google-fonts.js';
import type { HeadingFont } from './site-settings.js';
import { starterSlug, type StarterSettings } from '#lib/starter/settings.js';
import { describeSettings, SETTING_LABELS } from '#lib/starter/install.js';
import { ACCENT_PRESETS, DEFAULT_ACCENT, accentCss } from '#lib/accent.js';
import {
	LIBRARY,
	OVERWRITE_NOTE,
	PROJECT_NEEDS,
	INSTALLED_FILES,
	SKILL_LINE,
	changelogLine,
	plainDescription,
} from './install-brief.js';

/** Items upstream ships in two primitive flavors; this port has their Base UI one
 *  (`<name>-base`, served at r/<name>.json). tests/install-prompt.node.test.ts keeps the list
 *  in step with registry.json. */
export const DUAL_FLAVOR_SLUGS: ReadonlySet<string> = new Set([
	'accordion',
	'button',
	'checkbox',
	'checkbox-group',
	'combobox',
	'date-picker',
	'dialog',
	'dropdown',
	'mobile-drawer',
	'radio-group',
	'scroll-area',
	'select',
	'sidebar',
	'slider',
	'switch',
	'tabs',
	'thinking-steps',
	'tooltip',
]);

/** Items whose install pulls in fluid hover, directly or through a
 *  dependency. Each has a standard-hover twin under `r/standard/`, which the
 *  install URL points at when the site's Hover setting is Standard.
 *  Hand-maintained like the list above; tests/install-prompt.node.test.ts
 *  keeps it equal to the closure the postbuild derives from registry.json. */
export const FLUID_HOVER_SLUGS: ReadonlySet<string> = new Set([
	'accordion',
	'ask-user-questions',
	'breadcrumb',
	'calendar',
	'card',
	'carousel-dots',
	'checkbox-group',
	'color-picker',
	'combobox',
	'command-menu',
	'context-menu',
	'data-table',
	'date-picker',
	'dialog-sidebar',
	'dropdown',
	'input-group',
	'input-message',
	'queued-stack',
	'radio-group',
	'select',
	'sidebar',
	'sidebar-app',
	'sidebar-inset-topbar',
	'sidebar-search-field',
	'sidebar-user-footer',
	'sidebar-workspace-header',
	'table',
	'tabs',
	'use-fluid-hover',
	'use-merge-split',
]);

interface BuildInstallPromptOptions {
	/** Doc page slug (matches `componentEntries` / `systemList`). */
	slug: string;
	/** Registry item(s) the install command adds. Defaults to `slug`. */
	installSlug?: string | readonly string[];
	/** Where the site is served (`location.origin`): the registry is at /r on it. */
	site: string;
	/** The site's Hover setting. Standard installs the `r/standard/` twin,
	 *  which carries no fluid hover code. */
	hover?: HoverMode;
}

/** The registry URL of one item on `site`: its `r/standard/` twin when the
 *  hover is standard and the item has one. */
export function installUrl(site: string, item: string, hover: HoverMode = 'fluid'): string {
	const standard = hover === 'standard' && FLUID_HOVER_SLUGS.has(item) ? 'standard/' : '';
	return `${site}/r/${standard}${item}.json`;
}

/** The shadcn-svelte command that adds one or more registry items from `site`. */
export function installCommand(
	site: string,
	items: string | readonly string[],
	hover: HoverMode = 'fluid',
): string {
	const list = typeof items === 'string' ? [items] : items;
	return `npx shadcn-svelte@latest add ${list.map((item) => installUrl(site, item, hover)).join(' ')}`;
}

/** Builds the text behind the "Copy prompt" button on every doc page: a
 *  self-contained brief a visitor pastes into an AI coding agent. It carries
 *  the install command, a usage snippet, the main props, a one-line
 *  description, and the docs URL, so the agent can wire the component in
 *  without fetching anything. Per-component usage and props live in
 *  `prompt-entries.ts`; everything else is derived. */
export function buildInstallPrompt({
	slug,
	installSlug,
	site,
	hover = 'fluid',
}: BuildInstallPromptOptions): string {
	const items = installSlug ?? slug;
	const list = typeof items === 'string' ? [items] : items;
	const system = systemList.find((c) => c.slug === slug);
	const entry = system ?? componentEntries.find((c) => c.slug === slug);
	const name = entry?.name ?? slug;
	const description = plainDescription(entry?.description ?? '');
	const details: PromptEntry | undefined = PROMPT_ENTRIES[slug];

	const lines: string[] = [];
	lines.push(
		system
			? `Add the ${name} system from ${LIBRARY} to my SvelteKit app.`
			: `Add the ${name} component from ${LIBRARY} to my SvelteKit app.`,
	);
	lines.push('');
	lines.push('Install (shadcn-svelte CLI, pulls the shared libs and npm dependencies on its own):');
	lines.push(`${installCommand(site, items, hover)} --overwrite`);
	lines.push(OVERWRITE_NOTE);

	if (details?.usage) {
		lines.push('');
		lines.push('Usage:');
		lines.push(details.usage.trim());
	}

	if (details?.props?.length) {
		lines.push('');
		lines.push('Props:');
		for (const prop of details.props) lines.push(`- ${prop}`);
	}

	lines.push('');
	lines.push(SKILL_LINE);

	lines.push('');
	const about: string[] = [];
	if (description) about.push(stripTrailingPeriod(description) + '.');
	if (details?.flavorNote) about.push(details.flavorNote);
	if (hover === 'standard' && list.some((item) => FLUID_HOVER_SLUGS.has(item))) {
		about.push(
			`Standard hover: the item under the pointer lights, with no highlight gliding between items. Same API with fluid hover: ${list.map((item) => installUrl(site, item)).join(' ')}.`,
		);
	}
	about.push(`${PROJECT_NEEDS} ${INSTALLED_FILES}`);
	lines.push(about.join(' '));
	lines.push(`Docs: ${site}/docs/${slug}`);
	lines.push(changelogLine(site));

	return lines.join('\n');
}

function stripTrailingPeriod(s: string): string {
	return s.replace(/[.\s]+$/, '');
}

// ── The starter ─────────────────────────────────────────────────────────────

function hoverPath(hover: HoverMode): string {
	return hover === 'standard' ? 'standard/' : '';
}

/** The commands that scaffold a new app from the starter. Svelte: shadcn-svelte has no
 *  `create`, so it is three steps: `sv create` (SvelteKit, TypeScript, Tailwind), `shadcn-svelte
 *  init` with every answer on the command line, then `add` of the starter, which overwrites
 *  the layout, the home page and app.html. */
export function starterCommand(
	site: string,
	settings: StarterSettings,
	hover: HoverMode = 'fluid',
): string {
	return [
		'npx sv@latest create my-app --template minimal --types ts --add tailwindcss="plugins:none" --install npm',
		'cd my-app',
		"npx shadcn-svelte@latest init --preset vega --base-color neutral --css src/routes/layout.css --lib-alias '#lib' --utils-alias '#lib/utils' --components-alias '#lib/components' --ui-alias '#lib/components/ui' --hooks-alias '#lib/hooks'",
		`npx shadcn-svelte@latest add ${site}/r/${hoverPath(hover)}starter/${starterSlug(settings)}.json --yes --overwrite`,
	].join('\n');
}

/** The heading font the visitor picked on the site (right panel > Heading
 *  font). Not a starter setting: the starter always ships Inter, so the
 *  brief carries it as a step for the agent. */
export interface StarterHeading {
	font: HeadingFont;
	/** The Google Fonts family, when `font` is "custom". */
	custom: GoogleFont | null;
	/** The custom family's one heading weight; `null` keeps the role
	 *  weights (550, display 700). */
	weight: number | null;
}

/** The family a heading choice names, or null for Inter (nothing to do). */
function headingFamily(heading: StarterHeading | undefined): string | null {
	if (!heading || heading.font === 'inter') return null;
	if (heading.font === 'geist-serif') return 'Geist Serif';
	return heading.custom?.n ?? null;
}

/** The css2 URL for the cuts a static family's headings use, or the whole axis range of a
 *  variable one. Svelte: a stylesheet link where upstream loads the family with next/font. */
function headingFontHref(font: GoogleFont, cuts: number[]): string {
	if (font.a?.wght) return googleFontHref(font);
	const family = encodeURIComponent(font.n).replace(/%20/g, '+');
	const spec =
		font.i === 1 ? `:ital,wght@${cuts.map((w) => `1,${w}`).join(';')}` : `:wght@${cuts.join(';')}`;
	return `https://fonts.googleapis.com/css2?family=${family}${spec}&display=swap`;
}

/** The step that sets the headings' font, as the site renders it. */
function headingLines(heading: StarterHeading): string[] {
	const css = 'src/routes/layout.css';
	if (heading.font === 'geist-serif') {
		return [
			'Either way, set the headings in Geist Serif, as picked on the site (body text and components stay Inter):',
			`- Run npm i -D geist and copy node_modules/geist/dist/fonts/geist-serif/GeistSerif-Regular.woff2 to static/fonts/. ${css}: @font-face { font-family: "Geist Serif"; src: url("/fonts/GeistSerif-Regular.woff2") format("woff2"); font-weight: 400; font-display: swap; }`,
			`- ${css}: h1, h2, h3 { font-family: "Geist Serif", "Times New Roman", serif; font-variation-settings: normal !important; font-weight: 400 !important; font-synthesis-weight: none; }. Geist Serif has one Regular cut so far, so every heading is 400. !important because component titles set Inter's weight inline.`,
			`- Also in ${css}, the display role runs 4px larger for the serif: :root { --fs-display: 32px; --lh-display: 38px; --fs-display-compact: 28px; --lh-display-compact: 34px; } after the type scale.`,
		];
	}
	const font = heading.custom!;
	const title = heading.weight ?? 550;
	const display = heading.weight ?? 700;
	// Static families load named cuts only: the ones the headings use.
	const cuts = [...new Set([title, display].map((w) => nearestGoogleFontWeight(font, w)))].sort(
		(a, b) => a - b,
	);
	const weights =
		heading.weight === null
			? `font-weight: 550 !important; } and h1 { font-weight: 700 !important; }`
			: `font-weight: ${heading.weight} !important; }`;
	const available = googleFontWeights(font);
	const variable = !!font.a?.wght;
	return [
		`Either way, set the headings in ${font.n} (Google Fonts), as picked on the site (body text and components stay Inter):`,
		`- src/app.html: in <head>, <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin /> and <link rel="stylesheet" href="${headingFontHref(font, cuts)}" />.`,
		`- ${css}: h1, h2, h3 { font-family: "${font.n}", sans-serif; font-variation-settings: normal !important; font-synthesis-weight: none; ${weights} (!important because component titles set Inter's weight axis inline.)`,
		heading.weight === null
			? `- Headings keep Inter's role weights, 550 and 700 for h1${variable ? '' : `; ${font.n} draws the nearest of its weights (${available.join(', ')})`}.`
			: `- One weight, ${heading.weight}, for every heading, as picked on the site.`,
	];
}

/** Builds the home page's "Copy install prompt": a brief that has an agent start a
 *  new app from the starter with the visitor's "Make them yours" settings,
 *  or, in a folder that already holds an app, install the same components
 *  and settings into it. A heading font other than Inter adds a step that
 *  sets it up the way the site draws it. */
export function buildStarterPrompt(
	site: string,
	settings: StarterSettings,
	heading?: StarterHeading,
	customAccent: string | null = null,
	hover: HoverMode = 'fluid',
): string {
	const slug = starterSlug(settings);
	const family = headingFamily(heading);
	// A custom accent replaces the preset in words; the slug keeps the preset.
	const summary = describeSettings(settings, customAccent);
	// The color an existing app has to set itself: the tokens item installs
	// the default blue.
	const accent = accentCss(settings.accent, customAccent);
	const setAccent = accent !== accentCss(DEFAULT_ACCENT, null);
	const lines: string[] = [];
	lines.push(
		`Start a new SvelteKit app with ${LIBRARY}: every component installed, every system wired, set to ${summary}${family ? `, ${family} headings` : ''}${hover === 'standard' ? ', standard hover' : ''}.`,
	);
	lines.push('');
	lines.push('Run (sv, then the shadcn-svelte CLI, every answer on the command line):');
	lines.push(starterCommand(site, settings, hover));
	lines.push(
		"It creates the app in ./my-app; use the project's name instead. Then run npm run dev in it.",
	);
	lines.push('');
	lines.push('What it sets up:');
	lines.push(
		'- Every component in src/lib/components/ui (Base UI primitives from @mattpilott/base-ui-svelte), with the libs and hooks they share in src/lib and src/lib/hooks.',
	);
	lines.push(
		'- src/routes/+layout.svelte loads Inter with its opsz axis (@fontsource-variable/inter/opsz.css), so labels change weight without changing width.',
	);
	if (hover === 'standard') {
		lines.push(
			'- Standard hover: src/lib/hooks/use-fluid-hover.svelte.ts lights the item under the pointer, with no highlight gliding between items. Same API as fluid hover, so installing a component from r/ instead of r/standard/ brings the glide back.',
		);
	}
	lines.push(
		`- src/lib/components/providers.svelte holds the settings: mode-watcher (${settings.theme} by default, D flips light and dark) and FluidProvider (${settings.shape} corners, ${settings.size} size step, ${SETTING_LABELS.icons[settings.icons]} icons, reduced motion that follows the OS). Change a value there and every component follows.`,
	);
	lines.push(
		customAccent
			? `- src/app.html sets the accent on <html> as --fluid-accent (focus rings, the switch track and every accented detail read it). Change its value to "${customAccent}", the color picked on the site.`
			: `- src/app.html sets the accent on <html> as --fluid-accent (${ACCENT_PRESETS[settings.accent].label.toLowerCase()}, ${accent}): focus rings, the switch track and every accented detail read it.`,
	);
	lines.push(
		'- src/routes/+page.svelte: an app shell (sidebar and topbar) around a home screen to replace.',
	);
	lines.push(
		`- A later add takes one URL: npx shadcn-svelte@latest add ${site}/r/<name>.json --overwrite.`,
	);
	lines.push('');
	lines.push(
		'Already in a SvelteKit app with components.json? Install the same components and settings into it instead:',
	);
	lines.push(
		`npx shadcn-svelte@latest add ${site}/r/${hoverPath(hover)}setup/${slug}.json --overwrite`,
	);
	lines.push(OVERWRITE_NOTE);
	lines.push(
		`Then wrap the root layout's children in <FluidRoot> from src/lib/components/fluid-root.svelte (inside the theme provider, if any), load Inter with its opsz axis (npm i @fontsource-variable/inter, import '@fontsource-variable/inter/opsz.css' in the root layout, font-sans set to 'Inter Variable'), and default the theme to ${settings.theme}.${setAccent ? ` For the accent, put style="--fluid-accent: ${accent}" on <html> in src/app.html.` : ''}`,
	);
	lines.push('');
	if (family && heading) {
		lines.push(...headingLines(heading));
		lines.push('');
	}
	lines.push(SKILL_LINE);
	lines.push(`Docs: ${site}/docs`);
	lines.push(changelogLine(site));
	return lines.join('\n');
}
