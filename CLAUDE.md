# fluid-functionalism-svelte

Svelte 5 port of Fluid Functionalism (`mickadesign/fluid-functionalism`), shipped as a shadcn-svelte
registry. Upstream's registry source and tests at the sha in `.upstream/state.json` are the spec.
Components that touch a primitive use `@mattpilott/base-ui-svelte`, our Base UI port. Agents port, review
and fix; a person approves every merge.

## Commands

```bash
pnpm install
pnpm dev                                   # docs site
pnpm test                                  # jsdom
pnpm test:browser                          # Chromium
pnpm vitest run --project unit tests/fluid-hover   # one unit
pnpm check                                 # svelte-check, warnings fail
pnpm lint && pnpm fmt:check
pnpm autofix                               # Svelte autofixer on changed .svelte/.svelte.ts files
pnpm registry:build                        # static/r, served at /r
UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/registry.py $(python3 scripts/upstream/items.py) <new-item>
UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/map.py
UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/sync.py detect|repin   # monthly sync, .upstream/SYNC.md
pnpm exec oxfmt registry.json .upstream/map.json   # after either script
node scripts/shims.mjs                     # after editing registry.json
pnpm build                                 # registry + site, adapter-cloudflare
pnpm test:install                          # shadcn-svelte add every item into a fresh app (--kit 2|3)
UPSTREAM_DIR=../fluid-functionalism pnpm parity   # class strings, data-slot, exports, defaults vs upstream
pnpm build                                   # then, in a second terminal:
pnpm preview --port 4173 --strictPort        # and once it prints its URL:
pnpm popups --url http://localhost:4173      # popup close animations (cut / stuck) on the built site
pnpm visual --url http://localhost:4173      # probe screenshots + motion traces vs the upstream recording
pnpm motion --url http://localhost:3100 --record   # sweep every control on upstream (next start at the pin)
pnpm motion --url http://localhost:4173      # replay that sweep here, motion compared frame by frame
pnpm ssr --url http://localhost:4173 --jobs 3   # hydration must not snap what the server drew (vs tests/ssr/upstream.json)
node scripts/plant-{check,popup,visual,ssr,motion}-faults.mjs   # CI's planted faults; a check that misses one fails
```

`@mattpilott/base-ui-svelte` comes from npm. After `pnpm install`,
`PRIMITIVES_DIR=../base-ui-svelte node scripts/primitives.mjs` swaps in a local checkout. In this cloud container set
`PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`.

## Map

- `registry/default`, `registry/base`, `registry/blocks`, `registry/standard`: the same directories as
  upstream. One upstream `.tsx` with several exports becomes a folder with one `.svelte` file per
  export and an `index.ts` that re-exports upstream's names. Hooks become `.svelte.ts`. Plain
  TypeScript is copied unchanged. The first line of every file names its upstream path and sha.
- `registry.json`: upstream's items, same names, written by `scripts/upstream/registry.py`. Only the Base UI flavor is ported, under upstream's
  `-base` names; Radix-only items are absent.
- `src/lib`: generated import shims, so the site and tests import a registry file by its installed
  path (`#lib/utils.js`). `scripts/shims.mjs` writes them; never edit by hand. Beside them, as in
  upstream's `lib/`, site code ported from upstream (`reveal/presets.ts`, `typeset/generate.ts`).
- `scripts/generate-type-scale.mjs`, `scripts/generate-reveal.mjs`: upstream's generators for the
  marked blocks in `src/app.css`, `type-scale.ts` and `utils.ts`. Run them after editing their
  sources; `--check` is what the tests run.
- `src/routes`: the docs site. Not synced by the pipeline, but it matches upstream's site (Matt,
  2026-12-04): `src/lib/site/` ports upstream's `app/components/` (sidebar, layout), `src/lib/docs/`
  its `lib/docs/`, each file with its `Ported from` header.
- `tests/`: upstream's component tests, ported. First line names the source file and sha.
- `.upstream/map.json`: upstream path to Svelte path(s), sha and status. The sha and status come from the ports' `Ported from … @ <sha>` headers, so a port counts as ported only once its header names the pinned sha.
- `.upstream/SYNC.md`: the monthly upstream sync (detect, re-pin, port, PR).
- `.upstream/PORTING.md`: how to translate. `.upstream/DIVERGENCES.md`: every API difference.
- `.upstream/reference/`: upstream's own guideline files, copied as reference.

## Done means

1. Upstream's tests for the unit are ported first and fail, then pass, in `unit` and `browser`.
2. `pnpm check`, `pnpm lint`, `pnpm fmt:check`, `pnpm autofix`, `node scripts/shims.mjs --check` and
   `pnpm parity` pass. An intended difference goes in `.upstream/parity.json` with its reason.
3. The registry builds, and the item installs (once the install test exists). A popup that has a
   docs page gets its case in `scripts/verify-popups.mjs` (moved out of `PENDING`), and `pnpm popups` passes.
   `pnpm visual`, `pnpm motion` and `pnpm ssr` pass. After a re-pin, record upstream again first (`scripts/visual-check.mjs`
   and `scripts/verify-ssr.mjs`, top). A motion element that the server renders gets
   `style={motionStyle(m)}` beside `{@attach motion(m)}` (PORTING.md, Motion).
4. `.upstream/map.json` is updated with the upstream sha.
5. Any API difference has a line in `.upstream/DIVERGENCES.md`.
6. The PR note lists: upstream files ported, tests skipped with the reason for each, autofixer
   suggestions not taken and why, and the Svelte docs sections read.

## Hard rules

- Parity first: item names, export names, prop names, defaults, `data-slot` attributes and Tailwind
  class strings as upstream, class strings byte for byte. Keep upstream's comments.
- Never skip, loosen or delete a test to get a pass. A test that cannot pass is `it.skip` with a
  `// DIVERGENCE:`, `// PENDING(<unit>):` or `// TODO(needs-human):` comment, listed in the PR note.
- No API change without a line in `DIVERGENCES.md`.
- No new dependency without a stated reason in the PR. Registry dependencies map one to one from
  upstream's (`lucide-react` → `@lucide/svelte`, `@base-ui/react` → `@mattpilott/base-ui-svelte`).
- Runes only. No `export let`, no `on:` directives, no stores for component state.
- Read the Svelte docs section (Svelte MCP `get-documentation`) before using a feature. Where a
  best-practice suggestion conflicts with `PORTING.md`, `PORTING.md` wins.
- Never edit `static/r`, `src/lib` shims or other generated files.
- Do not claim affiliation with Fluid Functionalism, MUI or Base UI.

## Pointers

- `.upstream/PORTING.md` before porting anything.
- `.upstream/reference/motion-guidelines.md`, `component-documentation-guidelines.md`, `tone-of-voice.md`.
- `.claude/skills/`: `svelte-code-writer`, `svelte-core-bestpractices`.
- The primitives' own conventions: `kitto/base-ui-svelte` `.upstream/PORTING.md`.
