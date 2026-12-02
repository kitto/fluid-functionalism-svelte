# Divergences from Fluid Functionalism

Every place our public API differs from upstream, and why. One line each, grouped by item.

## All items

- `className` is `class`, DOM event props are lowercase (`onclick`). Svelte's attribute names.
- `ref` is a bindable prop. Svelte has no forwardRef.
- Hook arguments that change are getters (`useSize(() => size)`), and a hook that returns a primitive returns a getter (`useSurface()()`). A Svelte component's script runs once; see PORTING.md, "Hooks".
- Registry files import with `#lib/…` paths and explicit `.js` extensions. shadcn-svelte rewrites them to the app's `$lib` or `#lib` aliases on install.
- Only the Base UI flavor is ported. Items keep upstream's `-base` names; `r/<name>.json` and `r/base/<name>.json` both serve the Base UI flavor, where upstream's flat URL is Radix.
- `registryDependencies` in the built JSON are relative URLs (`./utils.json`), where upstream writes absolute ones. shadcn-svelte resolves them against the item's own URL.

## utils

- Also exports shadcn-svelte's `WithoutChild`, `WithoutChildren`, `WithoutChildrenOrChild` and `WithElementRef` types, because the item overwrites shadcn-svelte's `utils.ts` and its stock components import them.

## icon-context

- Icons come from `@lucide/svelte`. `IconComponentProps` takes `class`, not `className`.
- `useIcon(name)` returns a getter. `useIcons()` returns a live view of the map.

## key-cap

- `KeyCap` picks the sans face for glyph keys only when `children` is a string (`<KeyCap children="⌘" />`). A snippet's text cannot be read.

## live (new item)

- Svelte-only helper behind the hooks that return objects. No upstream file.

## motion (new item)

- Svelte-only adapter over the vanilla `motion` engine, standing in for `motion/react`. No upstream file.
