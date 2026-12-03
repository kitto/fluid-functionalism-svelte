# Divergences from Fluid Functionalism

Every place our public API differs from upstream, and why. One line each, grouped by item.

## All items

- `className` is `class`, DOM event props are lowercase (`onclick`). Svelte's attribute names.
- `ref` is a bindable prop. Svelte has no forwardRef.
- Hook arguments that change are getters (`useSize(() => size)`), and a hook that returns a primitive returns a getter (`useSurface()()`). A Svelte component's script runs once; see PORTING.md, "Hooks".
- Registry files import with `#lib/…` paths and explicit `.js` extensions. shadcn-svelte rewrites them to the app's `$lib` or `#lib` aliases on install.
- Only the Base UI flavor is ported. Items keep upstream's `-base` names; `r/<name>.json` and `r/base/<name>.json` both serve the Base UI flavor, where upstream's flat URL is Radix.
- Items upstream types `registry:item` with no files (`type-scale`, `typography`) are `registry:theme`. shadcn-svelte has no `registry:item`; a theme writes the same CSS.
- `registryDependencies` in the built JSON are relative URLs (`./utils.json`), where upstream writes absolute ones. shadcn-svelte resolves them against the item's own URL.

## utils

- Also exports shadcn-svelte's `WithoutChild`, `WithoutChildren`, `WithoutChildrenOrChild` and `WithElementRef` types, because the item overwrites shadcn-svelte's `utils.ts` and its stock components import them.

## button-base

- No `asChild`: a Svelte component cannot read or clone its children. Render as a link with `render="a"` and the link's attributes on the Button (`<Button render="a" href="/docs">`), or a `render` snippet that spreads the props it receives onto its element and renders their `children` (the button's internals) inside.
- A `render` element's own children are never the label; the label is always the Button's `children`.
- `ButtonProps` also takes a link's `href`, `target`, `rel`, `download`, `hreflang` and `referrerpolicy`, for `render="a"`.
- `ref` reaches the element through an attachment, so it is set whether the root is ButtonPrimitive, a tag or a `render` snippet that spreads its props.

## dialog-base

- `DialogTrigger` and `DialogClose` take no `asChild`. `render` is a tag name or a snippet: `{#snippet render(props)}<Button {...props}>Open</Button>{/snippet}`.
- `usePopupExit` lives in its own file per popup folder (`use-popup-exit.svelte.ts`) with a generic actions type, so the copies are identical files. Upstream keeps it inside each component file.

## dropdown-base

- `DropdownTrigger` is Base UI's `Menu.Trigger`, so `render` is a tag name or a snippet, as for `DialogTrigger`.
- `DropdownContext` is a context key. Provide it with `setDropdownContext({ ... })`, an object whose fields are getters, in place of `DropdownContext.Provider`. `DropdownSearchHostContext` the same, with `setDropdownSearchHostContext`.
- `MenuItemRenderOptions.element` is a snippet that takes the primitive's props and draws the row div with them merged in (React: an element passed as `render`). `renderMenuItem` is a snippet. MenuItem imports `mergeProps` from `@kitto/base-ui-svelte` to merge them.
- `MenuItem`'s `leading` is a snippet.
- `useControllableOpen(open, defaultOpen, onOpenChange)` takes getters and returns `[open getter, setOpen]`.
- `useSubmenuHost(container, hover, open)` takes getters for the container and `open`; `useReportSubmenu` takes getters.
- `useDropdownSearchHost(open)` takes a getter and returns a live object (`searchMounted` is a getter field).
- The search field listens for `input`, where React's `onChange` fires; a test's `fireEvent.change` is `fireEvent.input`.
- `DropdownSubContent` reads the text direction once, when it mounts, from the primitive's `useDirection`.

## scroll-area-base

- `ScrollArea`'s `ref` reaches the primitive root through an attachment in its props; the primitive root takes no `ref`.
- PENDING(scroll-area primitive): `@kitto/base-ui-svelte/scroll-area` is still at snapshot quality. Its scrollbar sets no `data-hovering` and its thumb sizes itself inline, so the scrollbar shows only while scrolling, not on hover. The classes are upstream's and start working when the primitive is ported at 1.9.

## popup

- `PopupShield`'s `anchor` is a getter for the element (React: a ref). The layer moves to `body` from an attachment.

## use-merge-split

- `useSelectionRuns(checkedIndices)` and `useMergeSplitBlocks(runs, itemRects, radius)` take getters and return getters.

## use-touch-primary

- `useTouchPrimary()` returns a getter.

## fluid-hover-highlight

- `onFrame` is accepted but not called yet. Only Table's dividers use it; it lands with Table.
- `class`, not `className`.

## use-fluid-hover

- `useFluidHover(() => element, () => options)`: getters, not a ref and an options object.
- `handlers` are `onmousemove`, `onmouseenter`, `onmouseleave`, `onclick`, spread with `{...hover.handlers}`.
- `registerItem(index, null, owner?)` takes the leaving element as an optional third argument, and leaves the slot alone when another element holds it. Svelte runs effect cleanups interleaved with re-runs, unlike React; see PORTING.md, "Effect order".
- `useFluidHoverSelect(store, select)` returns a getter: `$derived.by(useFluidHoverSelect(...))`.
- `useRegisterFluidHoverItem(() => registerItem, () => index, () => element)`: getters, not values and a ref.
- `sessionRef` is a plain `{ current }` object.

## icon-context

- Icons come from `@lucide/svelte`. `IconComponentProps` takes `class`, not `className`.
- `useIcon(name)` returns a getter. `useIcons()` returns a live view of the map.

## key-cap

- `KeyCap` picks the sans face for glyph keys only when `children` is a string (`<KeyCap children="⌘" />`). A snippet's text cannot be read.

## live (new item)

- Svelte-only helper behind the hooks that return objects. No upstream file.

## motion (new item)

- Svelte-only adapter over the vanilla `motion` engine, standing in for `motion/react`. No upstream file.
- `presenceList` is the AnimatePresence stand-in for keyed swaps; see PORTING.md, "Motion".

## ask-user-questions

- `currentIndex` and `answers` are bindable (PORTING.md). A controlled flow also writes the new value back to the prop on change; upstream leaves it to the parent.
- `ShortcutChip` takes no `suppressHydrationWarning`; Svelte has none. A Mac client patches the ⌃ glyph to ⌘ on hydration.
- `ArrowLeftKey` and `ArrowRightKey` are components of their own (`arrow-left-key.svelte`, `arrow-right-key.svelte`) that read the icon from the icon context, where upstream builds them in a `useMemo`. Internal; not exported.
- Footer button motion uses the adapter's `layoutPosition` (motion/react `layout="position"`), which animates when the button's parent changes its children or size, not after every render.
