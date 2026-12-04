# fluid-functionalism-svelte

An unofficial Svelte 5 port of [Fluid Functionalism](https://github.com/mickadesign/fluid-functionalism)
by Micka Touillaud, shipped as a [shadcn-svelte](https://shadcn-svelte.com) registry. Components that
touch a primitive are built on [`@mattpilott/base-ui-svelte`](https://github.com/kitto/base-ui-svelte).

Not affiliated with Fluid Functionalism, MUI or the Base UI team. Work in progress: see the open pull
requests for what is ported so far.

## Deploy

The docs site, with the registry at `/r`, runs on Cloudflare Workers through Cloudflare's GitHub
integration: every push to `main` deploys and, with preview builds on, other branches get preview URLs. `wrangler.jsonc`
names the Worker; the SvelteKit adapter fills in the rest at build time.

One-time setup in the Cloudflare dashboard (Workers & Pages > Create > Import a repository, pick
`kitto/fluid-functionalism-svelte`), then under the Worker's Settings > Build:

| Setting        | Value                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| Build command  | `node scripts/primitives.mjs && pnpm install --frozen-lockfile && pnpm build`                          |
| Deploy command | `npx wrangler deploy`                                                                                  |
| Build variable | `SKIP_DEPENDENCY_INSTALL` = `1` (the install needs `.primitives/`, which the build command puts there) |

pnpm comes from `packageManager` in `package.json` and Node from `.node-version`.
