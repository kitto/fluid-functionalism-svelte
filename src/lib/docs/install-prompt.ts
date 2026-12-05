// Ported from mickadesign/fluid-functionalism lib/docs/install-prompt.ts @ 6c7bfa59 (buildInstallPrompt)
// Svelte: the brief is for a SvelteKit app and installs with shadcn-svelte. Only the doc
// pages' prompt is ported: the starter's (the right panel's "Copy install prompt") needs a
// SvelteKit starter this site doesn't serve yet, and the playground's preset prompt waits for
// the playgrounds. One flavor, so there is no flavor sentence.
import { componentEntries, systemList } from './components.js';
import { PROMPT_ENTRIES, type PromptEntry } from './prompt-entries.js';
import type { HoverMode } from './site-settings.js';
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
