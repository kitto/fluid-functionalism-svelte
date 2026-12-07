# Porting Fluid Functionalism to Svelte 5

Upstream's registry source is the spec. Parity first: same item names, export names, prop names,
defaults, `data-slot` attributes and Tailwind class strings. Svelte idiom only where it costs
nothing. Every forced difference gets one line in `DIVERGENCES.md`.

## Order of work for a unit

1. Port upstream's tests for the unit into `tests/`, unchanged in intent. They fail.
2. Port the source until they pass in `unit` (jsdom) and `browser` (Chromium).
3. Add or update the item in `registry.json`, run `node scripts/shims.mjs`, and build the registry.
4. Update `.upstream/map.json` and, if an API differs, `DIVERGENCES.md`.

## Files

- One upstream file with one export becomes one file: `springs.ts` stays `springs.ts`,
  `use-fluid-hover.ts` becomes `use-fluid-hover.svelte.ts` when it uses runes.
- One upstream file with several exports becomes a folder: `registry/base/dialog.tsx` becomes
  `registry/base/dialog/`, one kebab-case `.svelte` file per component, the non-component code in
  `<name>.ts` (or `.svelte.ts`), and an `index.ts` that re-exports upstream's names.
- First line of every file: `// Ported from mickadesign/fluid-functionalism <path> @ <sha>`
  (`<!-- … -->` in `.svelte`). For a component split out of a bigger file, add `(ComponentName)`.
- Keep upstream's comments, in the same place.

## Imports

Registry files import each other by their installed path, with the extension:
`#lib/utils.js`, `#lib/shape-context/index.js`, `#lib/components/ui/button/index.js`,
`#lib/hooks/use-fluid-hover.svelte.js`. `shadcn-svelte registry build` swaps those prefixes for
placeholders and `add` swaps them for the app's own aliases, `$lib` or `#lib`. The extension keeps
the import valid under both. Inside one item's folder, import siblings relatively.

`registry.json` gives every file of a folder item an explicit `target` (`button/button.svelte`),
since the CLI flattens multi-file `registry:lib` items otherwise.

## React to Svelte 5

| React                                      | Svelte 5                                                             |
| ------------------------------------------ | -------------------------------------------------------------------- |
| `useState`, `useMemo`, `useCallback`       | `$state`, `$derived`, plain functions                                |
| `useEffect`, `useLayoutEffect`             | `$effect`, `$effect.pre`                                             |
| `useRef` (element)                         | `bind:this`, or an attachment when a hook needs the element          |
| `useRef` (value)                           | a plain `let`                                                        |
| `forwardRef`                               | `ref = $bindable(null)`                                              |
| `children` and node-valued props           | `Snippet` props with the same names                                  |
| `className`, `onClick`                     | `class`, `onclick`. Component callback props keep upstream's names   |
| `asChild` / `render` drawing a part as X   | the primitive's `render` snippet                                     |
| `value` / `defaultValue` / `onValueChange` | `value = $bindable()`, `defaultValue`, `onValueChange`               |
| `createContext` + `useContext`             | `setContext` / `getContext` with a `Symbol` key. Provider names stay |
| `Children`, `cloneElement`                 | children register with the parent through context                    |
| `useSyncExternalStore`                     | `$state` read through a getter, or `createSubscriber`                |
| `useId`                                    | `$props.id()`                                                        |
| `cva`, `clsx`, `tailwind-merge`            | unchanged                                                            |
| `lucide-react`                             | `@lucide/svelte` at the same version, same export names              |

### Hooks

A component's script runs once, so a hook cannot hand back a value it computed "this render".

- Arguments that change are passed as getters: `useSize(size)` becomes `useSize(() => size)`.
- A hook that returns an object returns a live view (`#lib/live.js`): each property read goes to
  the current value. Call sites keep upstream's shape: `const shape = useShape(); shape.item`.
- A hook that returns a primitive returns a getter. Read it with `$derived.by`:
  `const substrate = $derived.by(useSurface());`.
- Call hooks during component init, as in React.

Providers are components (`shape-provider.svelte`) that call a `set<Name>Context` helper with an
object whose properties are getters over the provider's state.

## Controlled roots

A primitive Root's `open` is bindable, and a value passed without binding it is overridden locally
on the next change (the primitives' DIVERGENCES, "bind:open"). Base UI leaves a controlled `open` to
the parent. A wrapper that passes `open` the way upstream does binds it through a setter that does
nothing: `bind:open={() => popupExit.rootOpen, () => {}}`. Otherwise a Tooltip held closed with
`forceOpen={false}` still opens on hover.

## Motion

Upstream uses `motion/react`. We use the same `motion` package (vanilla), the same version, and
`springs.ts` unchanged, through the adapter in `registry/default/lib/motion`:

| motion/react                              | Svelte                                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `<motion.div initial animate transition>` | `<div {@attach motion(() => ({ initial, animate, transition }))}>`                               |
| `exit` inside `AnimatePresence`           | `out:presence={{ exit, transition }}` on an element whose own block leaves                       |
| `AnimatePresence` + `key` change          | `presenceList(() => key)` and a keyed `{#each}` over its entries (see below)                     |
| `useReducedMotion()`                      | `useReducedMotion()` from the adapter, a getter over `prefersReducedMotion`                      |
| `useMotionValue`, `useTransform`          | `motionValue`, `transformValue` from `motion`                                                    |
| `layout="position"`                       | `{@attach layoutPosition(() => ({ transition }))}`                                               |
| `AnimatePresence mode="popLayout"`        | `out:presence={{ exit, transition, pop: true }}`, in a positioned parent                         |
| `AnimatePresence initial={false}`         | `presenceGroup()`: `{@attach group.attach}` and `initial: group.initial(…)`                      |
| `Reorder.Group` / `Reorder.Item`          | `reorderGroup(() => ({ axis, values, onReorder }))`: `.attach`, `.item(…)`                       |
| `layoutId` (a shared-layout morph)        | `{@attach layoutId(() => ({ id, transition }))}`; `layout` on a child: `{@attach layoutCorrect}` |
| `useAnimationControls()`                  | `animationControls()`: `{@attach controls.attach}`, `controls.set/start`                         |
| `layout` (size)                           | not in the adapter yet                                                                           |

motion/react writes an element's first frame into the server HTML: `initial`, or `animate` under
`initial={false}` (also inside `AnimatePresence initial={false}`), and a motion value's current
value. An attachment only runs once the page is up, so an element the server renders also gets
that frame as its `style`: name the props once and pass them to both,

```svelte
{@const m = (): MotionProps => ({ initial: false, animate: { width: open ? 256 : 0 } })}
<div style={motionStyle(m)} {@attach motion(m)} style:z-index={z}>
```

`motionStyle` reads the props once, untracked, so the attribute never changes while motion
animates. Other inline styles go in `style:` directives (a changing `style` string rewrites the
whole attribute). A caller's own `style` prop goes in as a getter, `motionStyle(m, () => style)`,
made once in the script, with `{@attach inlineStyle(() => style)}` for its later changes: a
template expression that reads the prop would re-run and put the first frame back over the
animated values. An element that spreads its props takes the style from that same const. A motion value bound by `styleEffect` gets `style:width={untrack(() => mv.get())}`.
A `{@const}` that a motion closure reads must come before it: on the client the closure can read
a later one unset, and the NaN transform it builds is dropped. Popups and other elements that only
mount in the browser need none of this. `pnpm ssr` catches a missed one.

As in motion/react, a new `animate` target animates only the values whose target changed; the
others keep their running animation. Each value animates in its own call, and
`onAnimationComplete` fires once every value a re-target started has finished.

Svelte makes an element inert as its `out:` transition starts. AnimatePresence leaves an exiting
element live: it keeps its hover until the pointer moves, and stays under the pointer until an
exit says `pointerEvents: "none"`. `presence` undoes the `inert`; a hand-written `out:` function
sets `node.inert = false` first (`row-reveal.svelte`). An exit's `pointerEvents` lands a frame
after the exit starts, as motion applies an instant value on its next frame.

Svelte transitions are local: `out:` plays when the element's own `{#if}` or `{#each}` row is
removed, not when an outer block is. That matches AnimatePresence, which only animates its direct
children.

On a key change, Svelte's keyed `{#each}` inserts the entering row before the one still running
its `out:` transition, so the leaving row paints on top. AnimatePresence keeps the leaving child in
place and puts the entering one after it. `presenceList` keeps that order: render every entry, give
`present` entries their `animate`, give leaving ones the `exit` target and call `done(key)` from
`onAnimationComplete`. `fluid-hover-highlight.svelte` is the worked example.

## Portals and pointer events

React bubbles events through the component tree, so a popup portalled out of a container is still
inside it for `onMouseEnter`/`onMouseLeave`: the pointer moving onto a crumb's menu, or onto the
shield laid over the page under it, is no leave. The DOM fires `mouseleave` there.
`useFluidHover` holds such a leave while a popup opened from inside the container is open, and
lets it go once the pointer reaches anything else; coming back is no enter. Moves inside a
portalled child reach React's `onMouseMove` too, and `isOwnEvent` drops them, as upstream does.

## Effect order

React runs every effect cleanup in a commit before any new effect. Svelte runs one effect's cleanup
and its re-run together, effect by effect. Code that registers in an effect and unregisters in its
cleanup must say who is leaving: a row that moves from index 0 to 1 can clean up index 0 after the
row now at 0 registered it. `registerItem(index, null, element)` in `use-fluid-hover` is the
pattern.

A cleanup reads state as it was when its effect last ran, not as it is now: Svelte hands an
effect's teardown the old values, so a `{#if}` block that removes itself does not see the state
that removed it. Upstream code that reads a ref refreshed in a layout effect from a cleanup
(`parentOpenRef` in `dropdown-sub.tsx`) keeps the ref: a plain variable an `$effect.pre`
refreshes, which runs before any effect's cleanup in the same update. `useSubmenuHost` is the
example.
