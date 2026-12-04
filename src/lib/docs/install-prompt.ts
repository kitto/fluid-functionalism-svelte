// Ported from mickadesign/fluid-functionalism lib/docs/install-prompt.ts @ 6c7bfa59 (buildInstallPrompt)
// Svelte: the brief is for a SvelteKit app and installs with shadcn-svelte. Only the doc
// pages' prompt is ported: the starter's (the right panel's "Copy install prompt") needs a
// SvelteKit starter this site doesn't serve yet, and the playground's preset prompt waits for
// the playgrounds. One flavor, so there is no flavor sentence and no hover twin.
import { componentEntries, systemList } from './components.js';
import { PROMPT_ENTRIES, type PromptEntry } from './prompt-entries.js';
import {
	LIBRARY,
	OVERWRITE_NOTE,
	PROJECT_NEEDS,
	INSTALLED_FILES,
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

interface BuildInstallPromptOptions {
	/** Doc page slug (matches `componentEntries` / `systemList`). */
	slug: string;
	/** Registry item(s) the install command adds. Defaults to `slug`. */
	installSlug?: string | readonly string[];
	/** Where the site is served (`location.origin`): the registry is at /r on it. */
	site: string;
}

/** The shadcn-svelte command that adds one or more registry items from `site`. */
export function installCommand(site: string, items: string | readonly string[]): string {
	const list = typeof items === 'string' ? [items] : items;
	return `npx shadcn-svelte@latest add ${list.map((item) => `${site}/r/${item}.json`).join(' ')}`;
}

/** Builds the text behind the "Copy prompt" button on every doc page: a
 *  self-contained brief a visitor pastes into an AI coding agent. It carries
 *  the install command, a usage snippet, the main props, a one-line
 *  description, and the docs URL, so the agent can wire the component in
 *  without fetching anything. Per-component usage and props live in
 *  `prompt-entries.ts`; everything else is derived. */
export function buildInstallPrompt({ slug, installSlug, site }: BuildInstallPromptOptions): string {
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
	lines.push(`${installCommand(site, installSlug ?? slug)} --overwrite`);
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
	const about: string[] = [];
	if (description) about.push(stripTrailingPeriod(description) + '.');
	if (details?.flavorNote) about.push(details.flavorNote);
	about.push(`${PROJECT_NEEDS} ${INSTALLED_FILES}`);
	lines.push(about.join(' '));
	lines.push(`Docs: ${site}/docs/${slug}`);
	lines.push(changelogLine(site));

	return lines.join('\n');
}

function stripTrailingPeriod(s: string): string {
	return s.replace(/[.\s]+$/, '');
}
