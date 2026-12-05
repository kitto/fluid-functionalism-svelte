# fluid-functionalism-svelte

An unofficial Svelte 5 port of [Fluid Functionalism](https://github.com/mickadesign/fluid-functionalism)
by Micka Touillaud, shipped as a [shadcn-svelte](https://shadcn-svelte.com) registry. Components that
touch a primitive are built on [`@mattpilott/base-ui-svelte`](https://github.com/kitto/base-ui-svelte).

Docs and demos: [fluidfunctionalismsvelte.com](https://fluidfunctionalismsvelte.com).

Not affiliated with Fluid Functionalism, MUI or the Base UI team.

## Install

Every component is a registry item, installed into your app with the shadcn-svelte CLI from the docs
site's `/r`, as upstream's are with shadcn:

```bash
npx shadcn-svelte@latest add https://fluidfunctionalismsvelte.com/r/button.json
```

Each docs page shows the command for its component. Items built on primitives install
`@mattpilott/base-ui-svelte` from npm at the range they declare (`^0.1.0`).

## Skill

`skills/fluid-functionalism-svelte` is an agent skill, ported from upstream's: the components and
the craft behind them for a coding agent, plus scripts that read a project's stack, check installed
files against the registry and measure a running page. Install it with
`npx skills add kitto/fluid-functionalism-svelte`. Its `references/craft.md` is generated from the
craft notes in `src/lib/docs/prompt-entries.ts` by `node scripts/build-skill-craft.mjs`.

## Releases

A release is a `v*` tag on `main` (`v0.1.0` first), with the registry served from the docs site as
`main` deploys. This repository publishes nothing to npm; the primitives do, from
[`kitto/base-ui-svelte`](https://github.com/kitto/base-ui-svelte).

## Deploy

The docs site, with the registry at `/r`, runs on Cloudflare Workers through Cloudflare's GitHub
integration: every push to `main` deploys and, with preview builds on, other branches get preview URLs. `wrangler.jsonc`
names the Worker; the SvelteKit adapter fills in the rest at build time.

One-time setup in the Cloudflare dashboard (Workers & Pages > Create > Import a repository, pick
`kitto/fluid-functionalism-svelte`), then under the Worker's Settings > Build:

| Setting                          | Value                  |
| -------------------------------- | ---------------------- |
| Build command                    | `pnpm build`           |
| Deploy command                   | `npx wrangler deploy`  |
| Non-production branch deploy cmd | `npx wrangler preview` |

`wrangler preview` needs the `previews` block in `wrangler.jsonc` (it can stay empty).

Workers Builds installs the dependencies itself. A Worker set up with the older command
(`node scripts/primitives.mjs && pnpm install --frozen-lockfile && pnpm build`, with
`SKIP_DEPENDENCY_INSTALL=1`) still builds: the script now does nothing without `PRIMITIVES_DIR`.

pnpm comes from `packageManager` in `package.json` and Node from `.node-version`.

### Domain

The site lives at `fluidfunctionalismsvelte.com` (`SITE` in `src/lib/docs/install-brief.ts`; the
skill, `registry.json`'s docs links and this README name it too). `wrangler.jsonc` lists the apex and
`www` as Custom Domains, so each deploy from `main` attaches them, with their DNS records and
certificates, as long as the zone is on the same Cloudflare account. To attach them before the first
deploy, or if a deploy reports it can't create them: Workers & Pages > `fluid-functionalism-svelte` >
Settings > Domains & Routes > Add > Custom domain, once for `fluidfunctionalismsvelte.com` and once
for `www.fluidfunctionalismsvelte.com`. Remove any existing `A`, `AAAA` or `CNAME` record on those
names first.

`www` is redirected to the apex by a zone rule: the zone > Rules > Overview > Create rule >
Redirect Rule > template "Redirect from WWW to Root" (301, preserve query string).

`workers.dev` and the per-version preview URLs stay on for branch builds. The doc pages' Copy prompt
buttons use the origin they are served from, so a preview's prompts install from that preview.
