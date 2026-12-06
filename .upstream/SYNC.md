# Monthly upstream sync

How this port follows `mickadesign/fluid-functionalism` after the initial port. Upstream ships a
release a month (`content/changelog/YYYY-MM.md`, merged on the first Friday of the next month),
so the sync is monthly. It ports everything upstream merged since the pin, released or not: the
pin is a sha, and the changelog month is copied along with it.

## Who does what

- `.github/workflows/upstream-sync.yml`, 06:23 UTC on the 9th of each month (after the first
  Friday) and by hand from the Actions tab: runs `scripts/upstream/sync.py detect` against
  upstream `main` and opens or updates the one open issue labelled `upstream-sync` with every
  changed upstream file, its unit kind and our ports. It changes no code and needs no secret.
- A Claude Code run on the 10th picks up that issue and follows the steps below, in one PR.
- Matt reviews and merges. Sync PRs are never merged by an agent.

Base UI has its own monthly sync in `kitto/base-ui-svelte` (its `.upstream/SYNC.md`). When
upstream moves `@base-ui/react` to a range our primitives do not cover yet, that sync and a
primitives release come first (step 5).

## Steps

1. Read the open `upstream-sync` issue. Clone upstream beside this repo and branch
   `sync/upstream-<head>` from `main` (or the branch your session is told to push to):

   ```bash
   git clone -q --filter=blob:none https://github.com/mickadesign/fluid-functionalism ../fluid-functionalism
   UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/sync.py detect --json ../sync.json
   ```

   Port to the head the issue names (`--head <sha>` on both commands), even if upstream has moved
   on since: the next month picks up the rest.

2. Re-pin, then commit it alone (`Sync: re-pin to <head>`):

   ```bash
   UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/sync.py repin --head <head>
   ```

   This moves `state.json` (sha, month), copies upstream's changelog files and Google Fonts catalog,
   and moves the header sha of every port whose upstream file did not change. Every header still
   naming the old sha is a port left to do: `git grep -l "@ <old sha>"`.

3. Check out upstream at the head (`git -C ../fluid-functionalism checkout <head>`) and port each
   unit in the issue's order, following `PORTING.md` and the hard rules in `CLAUDE.md`:
   - **component / test**: upstream's test changes first, seen failing, then the source. Bump the
     header of every file you bring up to date, and only those.
   - **site**: the docs pages and `src/lib/docs`, same rule. A new upstream file in an area we port
     (a sibling has a port) is ported; in an area we do not (playgrounds, TipTap editor) it is
     listed as not ported in the PR.
   - **skill**: carry the change into `skills/fluid-functionalism-svelte` in Svelte terms.
     `references/craft.md` is rebuilt by `node scripts/build-skill-craft.mjs`.
   - **registry**: `registry.py $(python3 scripts/upstream/items.py) [new items]`, `map.py`,
     `pnpm exec oxfmt registry.json .upstream/map.json`, `node scripts/shims.mjs`. A new upstream
     dependency gets a `DEPMAP` line in `registry.py`; a React package never passes through.
   - **radix / generated**: nothing to port. **other**: read it; port only what changes what we ship.
   - Pages upstream marks ahead of release: mirror its `AHEAD_OF_RELEASE` in
     `src/lib/changelog/load.server.ts`.

4. Re-record the visual baseline and the server-render recording at the new pin
   (`scripts/visual-check.mjs` and `scripts/verify-ssr.mjs`, top), and run every
   check in `CLAUDE.md` "Done means" on the whole branch. `git grep "@ <old sha>"` must come back
   empty except for units listed as needs-human.

5. If upstream's `@base-ui/react` range moved: the primitives need that Base UI version released
   first. Bump `@mattpilott/base-ui-svelte` in `package.json` and the `DEPMAP` range in
   `registry.py` once it is on npm; until then the units that need it stay at the old sha and the
   PR stays a draft.

6. Open the PR: title from the issue, body starting with the attribution lines, `Closes #<issue>`,
   the upstream compare link, a table of units (ported / skipped / needs-human, with the reason),
   and the `CLAUDE.md` PR note items. Post `@codex review`. Mark it ready once CI is green, Codex
   findings are answered (upstream's own bugs keep parity: "This matches upstream … Keeping
   parity.") and no unit is needs-human. Matt merges.

## When a unit cannot be finished

Its files keep the old sha in their headers, so `map.json` shows them `stale`; a test that cannot
pass is `it.skip` with `// TODO(needs-human):` naming why. The rest of the month still lands. The
next sync's `repin` leaves those headers alone, so they stay on the to-do list until ported.

## If detect fails

`pinned sha … is not an ancestor`: upstream rewrote its history. A person picks the new pin.
