// Ported from mickadesign/fluid-functionalism lib/docs/install-brief.ts @ 6c7bfa59
// Svelte: the brief installs with shadcn-svelte into a SvelteKit app. The site is
// prerendered on whatever host serves it, so its address is passed in at copy time
// (`site`), where upstream names its own domain. There is no skill line: upstream's skill
// teaches its React code, and this site has no skill page. The changelog is the page, as
// this site serves no Markdown copy of it.

/** The name the briefs use: this is an unofficial port, not upstream's library. */
export const LIBRARY = 'Fluid Functionalism for Svelte (an unofficial Svelte 5 port)';

/** Why the install command carries --overwrite: a stock shadcn-svelte project
 *  already has button, dialog, tooltip and friends, and this library's files
 *  install under the same names. Without the flag the CLI asks per existing
 *  file, so a person keeps the stock file next to the new ones, and an agent's
 *  non-interactive shell stops at the question. */
export const OVERWRITE_NOTE =
	"--overwrite replaces same-named stock shadcn-svelte files (button, dialog, ...) with this library's versions. Without it the CLI prompts per existing file and stops in a non-interactive shell.";

/** What the project has to have before an install works. */
export const PROJECT_NEEDS =
	'Needs a shadcn-svelte project: SvelteKit with Svelte 5, Tailwind v4, the `$lib` alias, and the Inter variable font loaded for the weight animations.';

/** Where installed files land, and how to change them. */
export const INSTALLED_FILES =
	'Installed files land in $lib/components/ui, $lib and $lib/hooks. Compose with props and class rather than editing them.';

/** Where an agent checks for changes later. */
export const changelogLine = (site: string) =>
	`Changelog (what changed, how to update): ${site}/changelog`;

/** Site copy allows a spaced em dash in descriptions; briefs do not. A
 *  pair around an aside becomes parentheses ("a ladder (36px and 28px)
 *  shared by"), a single one a colon. */
export function plainDescription(description: string): string {
	return description.replace(/\s+—\s+([^—]+?)\s+—\s+/g, ' ($1) ').replace(/\s+—\s+/g, ': ');
}
