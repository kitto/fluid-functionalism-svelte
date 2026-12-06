---
name: fluid-functionalism-svelte
description: >-
  Build Svelte 5 UIs with Fluid Functionalism for Svelte, an unofficial port of
  Fluid Functionalism shipped as a shadcn-svelte registry of animated
  components with a shared motion system: three spring speeds, a hover
  highlight that glides from item to item under the cursor, labels that change
  weight without layout shift. Use whenever the user mentions Fluid
  Functionalism in a Svelte or SvelteKit project, installs from its registry
  (`/r/<name>.json` with shadcn-svelte), asks for UI with
  satisfying/fluid/polished motion in a Svelte, SvelteKit, shadcn-svelte or
  Base UI project, builds any interface (settings dialogs, sidebars, command
  menus, chat UIs, forms, lists, tables) in a project with its components
  installed, asks to review/audit existing UI motion against the system, or
  asks to update installed components or what changed in a release. Also use
  before hand-writing animation code (hover highlights, icon swaps, weight
  changes, enter/exit transitions, page reveals, skeleton loading) there, so
  custom code follows the system instead of inventing timings. Bundled scripts
  read the stack fresh each run and write nothing.
---

<!-- Ported from mickadesign/fluid-functionalism skills/fluid-functionalism/SKILL.md @ 033f95e7 -->

# Fluid Functionalism for Svelte

An unofficial Svelte 5 port of [Fluid Functionalism](https://github.com/mickadesign/fluid-functionalism),
shipped as a [shadcn-svelte](https://shadcn-svelte.com) registry of components
where every transition makes a state change legible: springs instead of
durations, one hover highlight per list that glides from item to item under
the cursor, and labels that get heavier without moving their neighbours.
Components that touch a primitive are built on
[`@mattpilott/base-ui-svelte`](https://github.com/kitto/base-ui-svelte), a
Svelte port of Base UI. Not affiliated with Fluid Functionalism, MUI or Base UI.

Docs and live demos: <https://fluidfunctionalismsvelte.com>, with the registry
at `https://fluidfunctionalismsvelte.com/r`. Every component page has a **Copy
prompt** button whose text is a self-contained brief (install command, usage
snippet, props, docs URL).

Four jobs this skill covers:

1. **Know the project**: read the stack at the start of every run (next
   section). The read is fast and exact, so nothing is cached and nothing
   can go stale.
2. **Install and compose the components**: pick the right registry item,
   wire it in, and compose around what's already built in. The catalog is
   [references/components.md](references/components.md); the craft for every
   doc page and top-level block (the exact behaviors, values, and reasons
   baked into them) is [references/craft.md](references/craft.md). The
   catalog maps separately installable parts to the parent section that
   governs them. Reading that section before composing is what separates
   using this library from merely installing it.
3. **Write custom UI that belongs next to them**: when you build something
   the library doesn't ship, follow the motion system so it moves like the
   rest of the app. Read
   [references/custom-motion.md](references/custom-motion.md) before writing
   any animation, hover, or state-change styling by hand.
4. **Keep it current**: bring installed items up to the latest release
   without losing local work: [when asked to update](#when-asked-to-update).

## Every run: read the stack

Before installing, composing, or advising, run the stack script on the app's
directory, the one holding its `package.json` and `components.json`. That is
the current directory in most projects; in a monorepo, pass it:

```bash
node <skill>/scripts/stack.mjs [apps/web]
```

It needs only Node, finishes in under a second, and writes nothing. It reads
the dependencies the components need (Svelte 5, SvelteKit, Tailwind v4,
motion, shadcn-svelte wiring), checks the two silent quality killers
(reduced motion wired at the root through `FluidProvider` or
`<MotionConfig reducedMotion="user">`, Inter without the `opsz` axis), and
lists which pieces are installed and which same-named files are stock or
local. Every line cites the `file:line` it came from. Without Node, read the
same files by hand: [what to check](references/stack-audit.md#what-to-check).

**Facts are read, never remembered.** Every stack fact can be read again
faster than a cached copy can be verified, and a cached verdict that drifts
from the code misleads every session after it. So don't write audit results
into the project; they go in your reply.

**Decisions are the exception.** The code cannot show what the user decided:
fluid hover declined, a stillness or an off-token duration kept on purpose.
The script's `DECISIONS` line points at where earlier ones live, from the
app's directory up to the repository root. Read them, honor them, and never
re-raise what they settle. Recording a new one is opt-in and goes where the
project already keeps intent; see
[decisions](references/stack-audit.md#decisions).

Before every install, verify the target's current files and diff any
same-named file; only pass `--overwrite` when that check shows the targets
are still stock.

## When asked to audit or advise

Run the full audit in [references/stack-audit.md](references/stack-audit.md):
on top of the stack read, it picks the 2–5 UI upgrades that would help
most. Systems come first (motion tokens, fluid hover, surfaces, sizes), then
components, each rated impact / effort and ranked by impact-per-effort. UI
and design system only: infrastructure findings are stated as facts, never
pitched as recommendations. Three rules decide how those land, and they are
what separates advice from a lint report:

- **Write each one from the interface**, not from the code that causes it:
  what someone using the product sees now, on which surface, how often they
  are looking at it, and which quality it buys back. The file and the size
  of the fix are the footnote, never the headline.
- **A behavior the app has never had is a question, not a finding.** Fixing
  something the product already does badly is advice you give; introducing a
  new signature motion (fluid hover above all) changes how the whole thing
  feels, so ask before spending a slot on it. Stillness is often deliberate.
- **A blocked install is never a gate on the outcome.** Old Tailwind or
  Svelte 4 blocks the CLI, not the product getting better; every item is
  reachable by hand. Never front a migration the user didn't ask for.

**Measure, then advise.** When the app runs, point
[`scripts/audit.mjs`](scripts/audit.mjs) at its most-used routes before
recommending anything: it moves a real pointer and reports whether each
list's hover glides or blinks off between rows, whether selecting a tab
shoves its neighbours, which transition durations and control heights
actually ship, and whether the loaded font can render a weight change. Every
advice item and shortlist entry then passes the
[evidence gate](references/stack-audit.md#the-evidence-gate): a quoted
measurement or `file:line`, a surface people actually use, exactly one
correction, and a falsification pass that deletes whatever doesn't hold.
"No changes recommended" is a valid outcome; an audit that always finds
something teaches people to ignore it.

The shortlist goes in your reply. Because every entry cites its evidence,
the next audit rebuilds it from the code as it is then: fixed items drop out
on their own, and only declined ones need a decision to stay settled.

## When asked to update

When the user asks to update or upgrade the components, or what changed
since they installed them:

1. **Read the stack** (above).
2. **Check what's behind:**

   ```bash
   node <skill>/scripts/upgrade.mjs [apps/web]
   ```

   It compares every installed file with the item the registry ships today,
   ignoring what an install rewrites (the `#lib` import alias, `.js`
   extensions, line endings). `CURRENT` files need nothing. `DIFFERS` lists
   the rest with their line counts; `--diff <name>` (or a path) prints one,
   local on the `-` side, registry on the `+`. It writes nothing and needs
   network access to fluidfunctionalismsvelte.com.

3. **Read the changelog:** <https://fluidfunctionalismsvelte.com/changelog>, newest month first.
4. **Sort each difference.** A change the changelog explains is the registry
   moving on: re-install that item with its line from the report. A change
   it doesn't explain is a local edit: show it and ask before overwriting.
   Both in one file: re-install, then re-apply the edit, or better, move it
   into a wrapper so the next update keeps it (see Gotchas). `--overwrite`
   also rewrites the item's dependencies, which its line names: check those
   for local edits before running it.
5. **Migrate call sites** for every breaking change that touches an item the
   project uses. Renames fail `svelte-check`, so let it find them.
6. **Verify:** run `svelte-check` and the build, run `upgrade.mjs` again
   (every file reads `CURRENT`, or is a local edit the user kept), and report
   item by item what changed and what you left alone.

Never update by re-installing everything blind: `--overwrite` erases local
work, and a release can break call sites the install never touches.

## One-time project setup

The stack read tells you which of these are already done. Skip those.

1. **A shadcn-svelte project.** SvelteKit with Svelte 5, Tailwind v4, and a
   `components.json` (`npx shadcn-svelte@latest init`). Items install by URL,
   so there is no registry to add.
2. **Wire the system at the root.** One wrapper in the root
   `+layout.svelte`, like a theme provider. It brings reduced motion that
   follows the OS, the shape, the size step, and the icon set:

   ```svelte
   <script lang="ts">
   	import { FluidProvider } from '$lib/fluid-provider';
   	let { children } = $props();
   </script>

   <FluidProvider>{@render children()}</FluidProvider>
   ```

   Install it with `npx shadcn-svelte@latest add https://fluidfunctionalismsvelte.com/r/fluid-provider.json`.
   Without it, `<MotionConfig reducedMotion="user">` from `$lib/motion` (the
   `motion` item) covers the reduced-motion part on its own. Either way, every
   component honours the OS `prefers-reduced-motion` setting: transforms and
   layout animations drop, opacity and colour fades stay (they aid
   comprehension).

3. **Load Inter with its optical-size axis** if the project uses Inter and
   you want the weight animations to hold width. With Fontsource:
   `import '@fontsource-variable/inter/opsz.css'` (the plain `index.css`
   carries weight only). From Google Fonts: request
   `Inter:opsz,wght@14..32,100..900`. Self-hosted: a `@font-face` with
   `font-weight: 100 900` pointing at `InterVariable.woff2`. Without the
   `opsz` axis everything still works; labels just widen slightly when they
   get heavier.

## Installing components

```bash
npx shadcn-svelte@latest add https://fluidfunctionalismsvelte.com/r/button.json
npx shadcn-svelte@latest add https://fluidfunctionalismsvelte.com/r/dialog.json https://fluidfunctionalismsvelte.com/r/tooltip.json
```

Dependencies, shared libs (`springs`, `font-weight`, contexts), hooks, and
`@mattpilott/base-ui-svelte` resolve on their own: install the component you
want, not its plumbing. Items land in `$lib/components/ui`, `$lib` and
`$lib/hooks`, with imports rewritten to the project's aliases.

**Pass `--overwrite`** when the project's shadcn-svelte files are stock: this
library installs under the same names (`button`, `dialog`, …), and without
the flag the CLI asks per file; a non-interactive shell (you) exits at the
first question. But if those files carry local customizations or colocated
stories/tests (diff each target to find out), `--overwrite` destroys that
work: review or diff instead of a blind pass.

```bash
npx shadcn-svelte@latest add https://fluidfunctionalismsvelte.com/r/dialog.json --overwrite
```

**Hover.** Every item that brings fluid hover has a twin under
`https://fluidfunctionalismsvelte.com/r/standard/` that uses a plain per-row hover instead, for a project
that has decided against the gliding highlight. Install from one tree only.

Prefer a **block** when one matches the ask: `sidebar-app` (complete app
shell), `dialog-sidebar` (settings dialog), `queued-stack` (queued composer
messages) install as one item with every component they use, already
composed.

The full catalog (every component, system, and block, with registry names
and what each does) is in
[references/components.md](references/components.md). Read it when choosing
what to install; guessing names wastes an install round-trip.

## Composing with the system

Installed components already follow every rule. The rules matter when you
write UI _around_ them: a custom list, a bespoke card grid, an animated icon
of your own. The recipes and code snippets live in
[references/custom-motion.md](references/custom-motion.md); the shape of the
system:

- **Three spring speeds, tokenised.** `spring.fast` (0.08s) / `spring.moderate`
  (0.16s) / `spring.slow` (0.24s) from `$lib/springs`. The bigger the thing
  that moves, the slower the spring. Never hand-write a `duration`: import
  the token, and use its paired `.exit` tween for dismissals so exits read
  crisp instead of replaying the entrance backwards. Animate with the
  `motion` item's attachment (`{@attach motion(() => ({ animate, transition }))}`)
  and `out:presence`, or Motion's own `animate()`.
- **Page reveals are 1 class.** Install `reveal`, then put 1 class on the
  page's container: `reveal-landing` for a page read once, `reveal-product`
  for the app, `-subtle` for less. Slow data in the app shows shadcn-svelte's
  Skeleton (in the loading fill, `bg-hover`) in a `reveal-swap`, which
  crossfades it into the real block; `reveal-items` on both hands rows over
  one by one. Never hand-roll an in-view fade on every element, and keep the
  hero image and headline out of any reveal. Rules and recipe:
  [references/custom-motion.md](references/custom-motion.md#page-reveals-reveal).
- **One hover highlight per list.** Any custom list, menu, strip, or grid with
  hover uses `useFluidHover` + `<FluidHoverHighlight />` (install
  `use-fluid-hover`): never a per-row `:hover` background next to components
  whose highlight glides.
- **Weight without reflow.** Text that gets heavier on state
  (selected/active/open) uses the ghost-span pattern with `fontWeights`
  tokens, so the layout never shifts.
- **Type comes from six roles.** Size text with `typeClass(role, variant)` or
  `useSize().type.<role>` from `$lib/size-context` (display, title,
  subtitle, body, caption, micro; each a size and a line height); plain
  TypeScript imports `typeClass` from `$lib/type-scale`. Text uses 3 weights:
  `fontWeights.normal` for text, `fontWeights.semibold` for headings and
  selected items, `fontWeights.bold` only for the display style; never a
  Tailwind `font-*`. 2 text colors, foreground and muted, never an opacity
  step of them; no uppercase, no letter-spacing, no eyebrows. Never a raw
  `text-[13px]`, and never a bare `text-caption` inside `cn()`: stock
  tailwind-merge reads it as a color and drops it. A text field takes
  `useSize().field`, which adds 16px on touch screens so iOS Safari doesn't
  zoom the page into it on focus. Rendered markdown goes in `.typeset`
  (install `typography`), not hand-styled elements.
- **Icon swaps crossfade in one cell.** Two glyphs mounted in the same grid
  cell, fading with a touch of blur and scale: the slot never resizes.
- **Nested corners are concentric.** When a rounded surface sits close inside
  another, derive `inner radius = max(0, outer radius - inset - border)`; the
  inset is the interior spacing, usually parent padding, and the border is the
  parent's border width. The shipped shape pair (`container` 12/24px → `bg`
  8/20px) is fixed for a 4px total inset; sharp stays 1px at both levels. For
  any other inset use `nestedRadius()` from `$lib/shape-context` rather than
  reusing the pair. Past 24px, with asymmetric gaps, or when the inner
  surface does not reach the corner, treat the layers independently and tune
  by eye.
- **Icon-only controls name themselves.** Every icon-only button gets an
  `aria-label` and a tooltip with the same words. Two or more of them side
  by side go in one `TooltipGroup`, so a single bubble glides along the row
  instead of closing and reopening at every button. Every tooltip in a group
  takes the same `side`: mixed sides would send the glide across the
  buttons. A tooltip on a menu's trigger is forced closed while the menu is
  open, so it never reopens over the menu. A tooltip whose trigger is a
  component must reach a DOM node: `Tooltip`'s `children` snippet hands you
  the trigger props, and the component spreads them onto its element.
- **A keystroke is always the same cap.** Draw every shortcut with `KeyCap`
  or `KeyCaps` from `$lib/key-cap` (installed with `tooltip`): an 18px
  filled cap with no outline, `tone="inverted"` on dark surfaces. Never a
  hand-built `<kbd>`, a bordered cap, or bare shortcut text. In a tooltip,
  pass `shortcut="Esc"` to `Tooltip`: it stays the height of a tooltip
  without one.
- **Rows of controls share edges.** In a toolbar, table and footer, left
  content starts on one line (DataTable: 8px in) and the right-side icon
  buttons share one center line. Status badges inside table rows are
  `variant="ghost"`. Labels in a row of controls never wrap (Button is
  `whitespace-nowrap`): wrap or restructure the row instead.
- **Anything clickable that isn't a Button behaves like a ghost Button.**
  Hover fills with `--hover` and pressed with `--active` on a surface 1px
  inside the hit area, with a same-color 1px ring that collapses on press;
  the label lifts from muted to foreground on hover. A drag ghost is that
  pressed state lifted off the page (opaque over `--background`), and the
  slot it left stays empty, not dimmed.
- **Layout changes play from a snapshot.** Measure positions right before a
  change (not on every update), let it commit, then slide each element from
  its old place to 0 (FLIP) on the tier its size calls for. Expanding or
  collapsing a container swaps its content first, so the box moves around
  what it will show; the dismissal uses the tier's `.exit` tween. Recipe:
  [references/custom-motion.md](references/custom-motion.md#layout-changes-measure-change-play).
- **Menus never reflow under their own fills.** A menu row that comes and
  goes (a switch, a section) shifts every row below it out from under its
  selection fill: keep the row and disable it instead.
- **Move with `transform`/`opacity`**, never `top`/`left`/`width`/`height`:
  that keeps motion on the compositor and lets `MotionConfig` reduce it for
  free.
- **Theming is stock shadcn-svelte.** The project's existing theme tokens
  (colors, radii, fonts) apply as they are; don't invent parallel tokens.
  Icons are Lucide (`@lucide/svelte`) by default; swap libraries app-wide via
  `IconProvider` from `$lib/icon-context` (or `FluidProvider`'s `icons`), not
  by editing installed components.

## The last 1%: where the deep craft lives

The references here teach the system; the fine grain of each component (its
exact choreography, edge-case behavior, and the reasons) is also written
down. In order of reach:

- **[references/craft.md](references/craft.md)**: craft for every documented
  system and component plus each top-level block: the built-in behaviors,
  exact values, and the why. The catalog routes separately installable parts
  to their governing parent section. Read that section **before composing
  with, wrapping, extending, or imitating a component**: it keeps composed
  code from fighting behaviors it didn't know existed (the button already
  handles its own press geometry; select already acknowledges a pick for
  300ms; the panel already snaps under a collapsing child).
- **The installed source is the final word.** These components ship with
  their rationale in comments, and each file's first line names the upstream
  file it ports. Before modifying one, read its installed file
  (`$lib/components/ui/*`, `$lib/hooks/*`, `$lib/*`): never restyle or
  re-time from memory of what the stock shadcn-svelte version does.
- **API names follow Svelte.** craft.md describes the same components as
  upstream's: `class`, not `className`; DOM events are lowercase
  (`onclick`); content slots are snippets; a ref is `bind:ref`; hooks take
  getters for arguments that change (`useFluidHover(() => el)`); `render`
  (a tag name or a snippet) where React would use `asChild`.

## Gotchas

- **Don't edit installed components to change timing or hover behaviour**:
  wrap or compose instead. Edits are lost on the next `--overwrite` install
  and drift the app away from the system.
- **One flavor.** Upstream ships Radix and Base UI flavors; this port ships
  the Base UI one only, at the plain name (`https://fluidfunctionalismsvelte.com/r/select.json`, also served
  at `https://fluidfunctionalismsvelte.com/r/base/select.json`). There is no flavor to pick and nothing to
  consolidate.
- The registry expects Svelte 5 (runes), Tailwind CSS v4, and `motion`. The
  install test covers SvelteKit 2 and 3. On older stacks, flag the mismatch
  to the user before installing half a tree.
- If an install fails on a name, check the catalog in
  [references/components.md](references/components.md): the registry name is
  not always the component's display name (e.g. Fluid Hover →
  `use-fluid-hover`, Motion → `springs`, Surfaces → `elevated`).
- Hooks are `.svelte.ts` modules (runes inside), so import them with that
  extension's path: `$lib/hooks/use-fluid-hover.svelte`.
