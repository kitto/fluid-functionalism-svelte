// Ported from mickadesign/fluid-functionalism lib/docs/install-brief.ts @ d26eb157
// Svelte: the brief installs with shadcn-svelte into a SvelteKit app. SITE is this port's
// domain, where upstream names its own; the copy buttons still pass in the origin they run on
// (`site`), so a preview build's prompts install from that preview's registry. The skill is
// this port's (skills/fluid-functionalism-svelte, installed from this repository). The
// changelog is the page, as this site serves no Markdown copy of it.

/** Where the site and its registry (/r) live. The skill, the README, registry.json's docs links
 *  and wrangler.jsonc name the same host; tests/site-url.node.test.ts keeps them in step. */
export const SITE = 'https://fluidfunctionalismsvelte.com';

/** The name the briefs use: this is an unofficial port, not upstream's library. */
export const LIBRARY = 'Fluid Functionalism for Svelte (an unofficial Svelte 5 port)';

/** Why the install command carries --overwrite: a stock shadcn-svelte project
 *  already has button, dialog, tooltip and friends, and this library's files
 *  install under the same names. Without the flag the CLI asks per existing
 *  file, so a person keeps the stock file next to the new ones, and an agent's
 *  non-interactive shell stops at the question. */
export const OVERWRITE_NOTE =
	"--overwrite replaces same-named stock shadcn-svelte files (button, dialog, ...) with this library's versions. Without it the CLI prompts per existing file and stops in a non-interactive shell.";

/** The repository the skill installs from. */
export const SKILL_REPO = 'kitto/fluid-functionalism-svelte';

export const SKILL_LINE = `For the design details behind it (exact behaviors and values), add the Fluid Functionalism for Svelte skill: npx skills add ${SKILL_REPO}`;

/** The skill page's install: a prompt rather than the bare command, so the
 *  agent goes on to run the skill once on the project. It names the skill,
 *  so an agent that already has it skips the install. Global (-g) keeps the
 *  skill out of the user's repo; -y skips the CLI's prompts, which an agent
 *  shell can't answer. */
export const SKILL_INSTALL_COMMAND = `npx skills add ${SKILL_REPO} -g -y`;
export const SKILL_INSTALL_PROMPT = `Install the fluid-functionalism-svelte skill with \`${SKILL_INSTALL_COMMAND}\` (skip this if you already have it). Then read its SKILL.md and use it to audit this project.`;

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
