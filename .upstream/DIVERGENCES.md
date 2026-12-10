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
- `MenuItemRenderOptions.element` is a snippet that takes the primitive's props and draws the row div with them merged in (React: an element passed as `render`). `renderMenuItem` is a snippet. MenuItem imports `mergeProps` from `@mattpilott/base-ui-svelte` to merge them.
- `MenuItem`'s `leading` is a snippet.
- `useControllableOpen(open, defaultOpen, onOpenChange)` takes getters and returns `[open getter, setOpen]`.
- `useSubmenuHost(container, hover, open)` takes getters for the container and `open`; `useReportSubmenu` takes getters.
- `useDropdownSearchHost(open)` takes a getter and returns a live object (`searchMounted` is a getter field).
- The search field listens for `input`, where React's `onChange` fires; a test's `fireEvent.change` is `fireEvent.input`.
- `DropdownSubContent` reads the text direction once, when it mounts, from the primitive's `useDirection`.

## scroll-area-base

- `ScrollArea`'s `ref` reaches the primitive root through an attachment in its props; the primitive root takes no `ref`.
- PENDING(scroll-area primitive): `@mattpilott/base-ui-svelte/scroll-area` is still at snapshot quality. Its scrollbar sets no `data-hovering` and its thumb sizes itself inline, so the scrollbar shows only while scrolling, not on hover. The classes are upstream's and start working when the primitive is ported at 1.9.

## popup

- `PopupShield`'s `anchor` is a getter for the element (React: a ref). The layer moves to `body` from an attachment.

## use-merge-split

- `useSelectionRuns(checkedIndices)` and `useMergeSplitBlocks(runs, itemRects, radius)` take getters and return getters.

## use-touch-primary

- `useTouchPrimary()` returns a getter.

## fluid-hover-highlight

- `onFrame` reads the fill's live box from its computed style once per frame, after Motion's render step (the motion adapter's `onUpdate`), where motion/react hands `onUpdate` the values it computed. Opacity runs on the compositor, so it never passes through JavaScript here.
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
- `IconComponentProps` also names `aria-hidden`, which upstream's components pass to icons. JSX lets any dashed attribute through untyped; Svelte checks it.
- `useIcon(name)` returns a getter. `useIcons()` returns a live view of the map.

## key-cap

- `KeyCap` picks the sans face for glyph keys only when `children` is a string (`<KeyCap children="⌘" />`). A snippet's text cannot be read.

## live (new item)

- Svelte-only helper behind the hooks that return objects. No upstream file.

## motion (new item)

- Svelte-only adapter over the vanilla `motion` engine, standing in for `motion/react`. No upstream file.
- `presenceList` is the AnimatePresence stand-in for keyed swaps; see PORTING.md, "Motion".
- `onUpdate` is called every frame while an animation runs, and once as it ends, with every key the element has animated, read from its computed style (motion/react passes the values it computed).
- `MotionConfig` (`motion/motion-config.svelte`) stands in for motion/react's. Its `reducedMotion` applies page-wide while it is mounted, not to its subtree: the adapter drives the vanilla engine from attachments, which have no React tree to scope to. The innermost mounted one wins. Only `reducedMotion` is taken.
- `reorderGroup` stands in for `Reorder.Group` and `Reorder.Item`, for one axis (`x` or `y`; no `xy`, no axis detection). Items slide to new slots when the group's child list changes, not after every render, and auto-scroll near a scroll container's edge is not ported. The release spring is motion/react's `dragSnapToOrigin` inertia (stiffness 200, damping 40).
- A `pop` exit asks the parent's `layoutPosition` siblings to measure again, since taking a child out of flow changes neither the parent's child list nor its size.
- `motionStyle(props, extra?)` returns the inline style motion/react server-renders for a `motion.*` element (its `initial`, or its `animate` under `initial: false` or a `presenceGroup` mounting), since an attachment runs only in the browser. Elements that render on the server pass it as `style` beside the attachment (PORTING.md, Motion). `inlineStyle(style)` applies later changes to a caller's `style` prop declaration by declaration, so they never rewrite the animated values.
- `animationControls()` stands in for `useAnimationControls()`: `{@attach controls.attach}` on the element, then `set` and `start`.
- `layoutId(() => ({ id, transition }))` stands in for `layoutId`, for the one case upstream uses: an element that mounts while another with its id is still leaving (under an exit) starts in that element's box and morphs into its own with a transform; the leaving one follows the same box and keeps its exit's fade, and the entering one fades in over the first half, as motion/react's crossfade. The id is read at mount, so a later id only joins the group, and a member scales about its centre while it has one, as motion/react's projection draws it. `layoutCorrect` stands in for `layout` on a child that keeps its size while the parent morphs. Full `layout` (size) animation is not ported.

## ask-user-questions

- `currentIndex` and `answers` are bindable (PORTING.md). A controlled flow also writes the new value back to the prop on change; upstream leaves it to the parent.
- `ShortcutChip` takes no `suppressHydrationWarning`; Svelte has none. A Mac client patches the ⌃ glyph to ⌘ on hydration.
- `ArrowLeftKey` and `ArrowRightKey` are components of their own (`arrow-left-key.svelte`, `arrow-right-key.svelte`) that read the icon from the icon context, where upstream builds them in a `useMemo`. Internal; not exported.
- Footer button motion uses the adapter's `layoutPosition` (motion/react `layout="position"`), which animates when the button's parent changes its children or size, not after every render.

## fluid-provider

- `children` is a snippet. Reduced motion follows the OS through `MotionConfig`, page-wide while the provider is mounted (see motion).

## use-keyboard-nav-gate

- `useKeyboardNavGate(() => open)` takes a getter. `keyboardNavRef` is a plain `{ current }` object.

## use-fluid-hover-standard

- The same signatures as use-fluid-hover above (getters in, a live object out, lowercase handlers), so a component imports either from the installed path. `handlers.onclick` is present and does nothing, as upstream's standard hook takes no click.
- The standard highlight calls `onFrame` once per position, as upstream's does.

## icons-tabler, icons-phosphor, icons-hugeicons

- The glyphs come from each library's Svelte 5 package: `@tabler/icons-svelte-runes`, `phosphor-svelte` (its `…Icon` names) and `@hugeicons/svelte`. HugeIcons' Play and Pause slots come from `@lucide/svelte`.
- Tabler and Phosphor glyphs are imported one module each (`@tabler/icons-svelte-runes/icons/x`, `phosphor-svelte/lib/XIcon`): their barrels compile every glyph, which took a test run from 6 to 87 seconds.
- An adapter is a component function that calls the glyph's component with mapped props through getters, where upstream's is a React function component.
- `phosphor-svelte` declares a peer dependency on Vite 5 or later.

## icons-fluid

- One more file than upstream's: `fluid-icon.svelte` draws a glyph (upstream's `makeIcon` returns a React component), and each slot is an adapter that calls it with the size, stroke and class through getters, as the other sets do. The mask ids come from `$props.id()` where upstream's come from `useId()`.

## icons-untitledui

- Not ported (Matt, 2026-12-02). `@untitledui/icons` is React only, and its LICENSE bans redistributing the icons or building icon libraries from them, so the glyphs can't be vendored. The other five sets cover the icon slots.

## reveal

- `skeleton` stays a bare registry dependency, as upstream, and resolves to shadcn-svelte's Skeleton.

## input, textarea

- `value` is bindable (`bind:value`), for upstream's `value` and `onChange`. Native events keep their DOM names: `oninput` fires on every keystroke and on a stepper click, as React's `onChange` does, and `onchange` on commit.
- A file input renders its own `<input>` without `bind:value`, which Svelte refuses on a file input.

## field

- `FieldLabel` takes `for`, the label's attribute in Svelte, where upstream's React takes `htmlFor`.
- Field links its descriptions and errors to the control from a MutationObserver over its subtree, a microtask after a message mounts or unmounts. Upstream re-links after every render of the Field.
- `FieldError` children are a snippet or nothing, so upstream's case of children that are `false` doesn't arise. Any snippet counts as content.

## checkbox-base

- `checked` is bindable (`bind:checked`). An unbound `checked` is overridden locally on toggle, as every bindable prop here (see bind:open in the primitives).

## card

- A `CardImage` tells its `Card` it is there through context as it initializes, where upstream scans the card's children first. In server-rendered HTML the card renders before its children, so it doesn't know about the image yet: an inline card's leading image, and the classes an image changes, arrive at hydration.
- `Card` also takes an `image` prop (`{ src, alt?, class? }`, CardImage's fields), which upstream doesn't have. The card knows about it before it renders, so server-rendered HTML already has the image and the inline layout. Pass the image this way or as a `CardImage` child, not both.
- Cards in a `CardGroup` claim their places as they initialize, where upstream counts the group's children first. In server-rendered HTML each card renders before the ones after it, so it counts as the last: the group's dividers, and the divider a selected card drops, arrive at hydration.
- A card inside a wrapper element in a `CardGroup` gives its place back once it mounts, as upstream's `cloneElement` numbers only direct children. Upstream also counts the wrapper itself as a place; here only cards count, so the cards after a wrapper number one lower.
- An inline card that opens with a `CardMedia` takes the media's 14px inset (13px in a frame) through a `has-[>div>[data-slot=card-media]:first-child]:` variant, where upstream checks the card's first child. The CSS finds it in server-rendered HTML too. twMerge can't merge a variant with plain padding, so the card leaves the inset out when its `class` holds a plain `p-`, `px-` or `pl-` utility, which is what upstream's merge does.

## checkbox-group-base

- `checkedIndices` is read reactively: pass a `SvelteSet`, or a new `Set` on each change.

## radio-group-base

- Each `RadioItem` tells its `RadioGroup` its `value` and `selected` through context as it initializes, where upstream scans the group's children. Rows take their place from their `index`. In server-rendered HTML a row before the selected one renders before the group knows of the selection, so the first row can also be a tab stop until hydration.

## select-base

- Upstream walks `SelectContent`'s children for each `SelectItem`'s value and label, so the trigger can show an initial value's label before the popup has opened. A Svelte component can't read its children, so `Select` renders them a second time, before the primitive's Root, with a collector in context: each `SelectItem` hands over its value and its children snippet as the label and draws nothing, `SelectContent` renders only its children, and `SelectTrigger`, `SelectGroup`, `SelectLabel` and `SelectSeparator` draw nothing. Anything else placed directly in `Select` or `SelectContent` renders in both places. The pass runs before the trigger, so server-rendered HTML already shows an initial value's label.
- `SelectItem` passes no `label` to the primitive's item: its children are a snippet, never a string. Typeahead reads the row's text instead, as Base UI does without one.
- `value` is bindable (`bind:value`). An unbound `value` is overridden locally on change, as `checked` is in checkbox-base; `value` with `onValueChange` still works.

## input-group

- `InputField`'s `value` is bindable (`bind:value`), and `onChange` is optional. Upstream requires both `value` and `onChange`; `value` stays required here, and the pair still works.

## thinking-indicator

- The glyph's morph animates `attrD`, where upstream's `motion.path` animates `d`. Motion's `animate()` writes a key the element's style knows to the style, and Chrome's style takes `d` only as `path("…")`, so a bare `d` never moves. `attrD` writes the `d` attribute, as `motion.path` does.

## carousel-dots

- The autoplay clock reads the props as they are on each frame, untracked, where upstream keeps the latest values behind a ref. Neither restarts the clock when a prop changes.

## code-block

- `title` is a string or a snippet, and `children` a snippet, for upstream's ReactNode.

## sidebar-base, sidebar-core, sidebar-menu

- No `asChild` on `SidebarGroupLabel`, `SidebarGroupAction`, `SidebarMenuButton`, `SidebarMenuSubButton` or `SidebarMenuAction`. `render` is a tag name (`render="a"` with the link's attributes on the part) or a snippet that spreads the props it receives onto its element and renders their `children` inside. `resolveSlotTemplate` is not exported; `SlotElement` takes `render`, `defaultTag`, `elementRef` (an attachment), `props` and `children`.
- A collapsible `SidebarGroup` folds its `SidebarGroupContent`, which draws upstream's measured-height wrapper around itself (Matt, 2026-12-04). Upstream folds everything after the label. Rows outside a `SidebarGroupContent` stay visible when the group closes. In server-rendered HTML a closed group renders folded (`h-0`).
- `SidebarGroupLabel`, `SidebarMenuButton` and `SidebarMenuSubButton` take a `label` prop for the leading text that truncates (and, on menu rows, holds its width across the active weight); `children` then render after it as flex siblings. Without `label`, children that render text alone are the label, read from the DOM once they mount. The server can't read them, so it draws all children as the label, laid out (through a `:has()` class) as the label-less row when they render an element; once the page is up those swap to that row in place. Children that render an element render as upstream's label-less content. Upstream splits leading text from elements among its children, so text followed by an element (`Agents <Chevron />`) needs `label` here.
- The header hover scope wraps the label only. Header actions report their own hover to the group, which reveals the label's chevron as upstream's shared wrapper does.
- `SidebarGroupAction`, `SidebarMenuAction`, `SidebarMenuActions` and `SidebarMenuBadge` register with their group or row through context as they mount, where upstream counts children. In server-rendered HTML the label's padding and a row's trailing gutter arrive at hydration.
- `SidebarProvider`'s and `SidebarGroup`'s `open` are bindable (`bind:open`); `open` with `onOpenChange` still works. `SidebarInput`'s `value` is bindable.
- `useSidebar()` returns a live view: read its fields where they are used, not destructured at the top of a script. `useShortcutKey()` returns a getter.
- `useTriggerOpen(onToggle)` takes a getter and returns an attachment, where upstream returns a ref callback.

## sidebar-workspace-header, sidebar-user-footer, sidebar-search-field, sidebar-inset-topbar, sidebar-app

- Each block installs in a folder of its own, `components/<item>/`, imported through its `index.ts` (`#lib/components/sidebar-workspace-header/index.js`). Upstream installs all five under `components/sidebar-app/`, one file each.
- `name` is a string or a snippet; `tile`, `avatar` and `menu` are snippets, for upstream's ReactNode props. `WorkspaceTile` takes `class` and string or snippet `children`.
- `SidebarSearchField`'s `value` is bindable, as `SidebarInput`'s is.
- `sidebar-app`'s page installs at `src/routes/sidebar/+page.svelte`, for upstream's `app/sidebar/page.tsx`. Its cookie note shows a SvelteKit server load.
- `AppSidebar` wraps each section's rows in `SidebarGroupContent`, which is what a collapsible group folds here (see sidebar above), and its New row passes its text as `label` because a shortcut chip follows it.

## dialog-sidebar

- Installs at `components/dialog-sidebar/`, as upstream, with an `index.ts`; the section panels and `SettingRow` are files of their own (internal; not exported). Upstream keeps them in `settings-dialog.tsx`.
- The panels' selects and the narrow-screen section select use `bind:value`, for upstream's `value` and `onValueChange`.

## banner

- A `BannerDescription` tells its `Banner` it is there through context as it initializes, where upstream scans the banner's children first. In server-rendered HTML the banner renders before its children, so `data-described` (and the action layout it switches) arrives at hydration.
- `style` is a string: the banner's own declarations (`--banner-tone`, `--banner-fill`, the fixed variant's fill) lead it and the caller's `style` follows, so the caller's wins, as upstream's spread of a style object does.

## confirmation

- `title` and `description` are a string or a snippet, for upstream's ReactNode.

## context-menu

- `ContextMenuTrigger`'s `render` is a snippet that spreads the props it receives on its element, for upstream's cloned ReactElement. The element's own `oncontextmenu` and `onkeydown` go on the `ContextMenuTrigger`, which runs them first, as upstream runs the render element's own.

## input-copy

- The icon variant's tooltip is the ported Base UI Tooltip, where upstream imports `registry/radix/tooltip` directly (the Radix flavor is not ported). Its props are the same, and the copy-state tooltip behaves the same: it opens after 500ms, says "Copied" when it was showing as the press began, and stays shut after the 2000ms window until the pointer comes back.

## table

- `hoverMarker` is a snippet that takes the lit row's index (`Snippet<[index: number]>`), for the function upstream calls.
- `TableEmpty`'s `title` and `description` take a string or a snippet, and `action` a snippet, for ReactNode.
- `selectionMirrors` draw their backgrounds in a `display: contents` wrapper moved into each mirror element, for createPortal.
- The rule positions the highlight reads are dropped when rows come, go or resize (a ResizeObserver and a MutationObserver), where upstream drops them on every new `children`. Svelte has no per-render `children` to compare.
- `ref` is bindable on every part (`bind:ref`), for forwardRef.

## accordion-base

- `value` is bindable (`bind:value`) on `Accordion` and `AccordionGroup`. An unbound `value` is overridden locally on change, as `value` is in select-base; `value` with `onValueChange` still works.
- `ref` is bindable on every part (`bind:ref`), for forwardRef.
- An `AccordionGroup`'s hover rows come from each `AccordionItem` registering itself through context as it mounts, as upstream does with refs. Its `onFocus` / `onBlur` are `onfocusin` / `onfocusout`, Svelte's bubbling focus events.

## file-thumbnail

- The object URL is taken in an effect, for useSyncExternalStore: the first render has none, as upstream's.
- `class`, not `className`.

## chat-message

- `initial`, `animate` and `transition` are props, for the HTMLMotionProps upstream spreads onto its `motion.div`. AnimatePresence's `initial={false}` has no Svelte counterpart, so a message already there when the transcript first renders takes `initial={false}` itself. Other motion props (`exit`, `layout`, `whileHover`, …) are not taken.
- `time` takes a string or a snippet, `actions` and `children` snippets, for ReactNode.
- `style` merges with the entrance's `transform-origin`, which stays set; upstream's `style` prop replaces it.
- `ref` is bindable (`bind:ref`), for forwardRef.

## message-scroller

- `useMessageScroller()` returns `atEnd` as a getter, so it stays live in Svelte.
- The viewport is a plain `div`: motion/react's `layoutScroll` has no counterpart, and the adapter's `layoutPosition` already re-bases on scroll instead of animating it.
- Rows count as history until the microtask after the scroller mounts, where upstream relies on React running child layout effects before the parent's.
- `MessageScrollerButton` takes `onclick`, for `onClick`.
- `ref` is bindable on every part (`bind:ref`), for forwardRef.

## input-message

- `value` is bindable (`bind:value`), and `onValueChange` is optional. An unbound `value` is overridden locally on change, as `value` is in select-base; `value` with `onValueChange` still works.
- `leftSlot` and `rightSlot` are snippets that receive `{ openFilePicker, files }`, for upstream's node or render function.
- `textareaProps` takes Svelte's attribute names: `class` (merged with the field's classes, as upstream merges `className`), and `onfocus`/`onblur` (composed with the internal handlers).
- `ref` is bindable (`bind:ref`), for forwardRef. `style` is a string; the state edge's `box-shadow` goes before it, so a consumer's `box-shadow` still wins, as upstream spreads `style` after it.
- AnimatePresence's `initial={false}` is the adapter's `presenceGroup`: regions there when the composer mounts, and tiles and rows there when their region mounts, skip their entrance.
- The send glyph's `mode="wait"` swap is kept by hand, as in input-copy: the glyph on screen plays its exit before the next one enters.
- Alt+↑/↓ on a queued row refocuses the row after it moves: Svelte's keyed `{#each}` moves that row's own node, which blurs it, where React moves its neighbour.

- `children` is a snippet, and `triggerRef` a `{ current }` box (Base UI's `finalFocus` takes one), for a React ref.
- Its own copy of `use-popup-exit.svelte.ts`, as the dialog's (tests/popup-exit-sync.node.test.ts keeps them identical).

## thinking-steps-base

- `open` is bindable (`bind:open`). A toggle writes it back; an unbound `open` is overridden locally, as every bindable prop here. `onOpenChange` still fires.
- The header's `children` is a snippet; with none, the header reads "Thinking" (upstream defaults the prop to that string).
- `meta` on ThinkingStepsHeader and ThinkingStep is a string, a number or a snippet, for upstream's ReactNode. `children` everywhere is a snippet.
- `ThinkingStepsOpenContext` and `ThinkingStepsRunningContext` are one internal context (`setThinkingStepsContext` / `useThinkingSteps`), an object of getters. Neither is exported upstream.
- An open panel waits for its first measured height before it animates, where upstream's first target is 0 for the commit before the measure lands. Both snap to the measured height on mount.

## slider-base

- `value` is bindable (`bind:value`), and `onChange` is optional. An unbound `value` is overridden locally on change, as `value` is in select-base; `value` with `onChange` still works.
- `ref` is bindable (`bind:ref`), for forwardRef. On the default step it lands on the bordered row, as upstream's forwarded ref does.
- `trackStyle` and `fillStyle` take a CSS declaration string, for CSSProperties.

## breadcrumb

- No `asChild` on `BreadcrumbLink`. `render` is a tag name (`render="span"`) or a snippet that spreads the props it receives onto its element (a framework's link) and renders their `children` inside. The crumb's own props win over the app's where both set one, as upstream merges them onto the child; classes and styles join and both handlers run.
- A crumb's text is read from its children once they mount (Matt, 2026-12-04, "Read it from the DOM, as Sidebar does"). Children that render text alone are the label that truncates and the full name in the cut-name tooltip. Server-rendered HTML draws all children in the label's span, which is `display: contents` (a `has-[>*]:` class) when they render an element; the tooltip arrives at hydration. Children that render an element render as upstream's label-less content. Text beside an icon goes in the `label` prop, which renders after the children, where upstream finds the text among them.
- An ellipsis-only `BreadcrumbButton` gets its "Show hidden steps" name once its children mount, so in server-rendered HTML it arrives at hydration.
- Every crumb sits inside its cut-name `Tooltip`, which stays closed while the name fits or the crumb's menu is open. Upstream adds the tooltip only once it has text, which here would remount the crumb when its text is read.
- `separator` is a string, a snippet or `null`, for a ReactNode.
- `useBreadcrumbCollapse(() => options)` takes its options as a getter and returns `{ listRef, hidden }`: `listRef` is an attachment for `BreadcrumbList` (`{@attach listRef}`) and `hidden` is a live value. Upstream returns a ref object and a number.
- `ref` is bindable (`bind:ref`) on every part, for forwardRef.

## color-picker

- Built on the Base UI Slider and Tooltip (`slider-base`, `tooltip-base`), the only flavor this port has; upstream's file imports the Radix ones. The rails render the same compact engine, and each hue or alpha thumb is a range input named by the Slider's `aria-label`, where Radix puts `role="slider"` on a span.
- `value` is bindable (`bind:value`) on `ColorPicker` and `ColorPickerPopover`, and `open` on `ColorPickerPopover`. An unbound value is overridden locally on change, as every bindable prop here; `onValueChange` and `onOpenChange` still fire.
- `ref` is bindable (`bind:ref`) on `ColorPicker`, `ColorPickerPopover` and `ColorSwatch`, for forwardRef.
- `ColorTile`'s `style` is a CSS declaration string, for CSSProperties.
- `ColorPickerPortalContainer` takes the element as `value`, read through a getter, so a container bound after the provider mounts reaches the format menu.
- The eyedropper button and the named-swatch match wait for the first effect after mount, where upstream's `useSyncExternalStore` reads the client on a client-only first render too.
- Its own copy of `use-popup-exit.svelte.ts`, as the dropdown's (tests/popup-exit-sync.node.test.ts keeps them identical).

## combobox-base

- `ComboboxList` `children` is a snippet that takes the item and its index (`{#snippet children(item, index)}`), for upstream's function child. Rows still learn their index from the list.
- `value` is bindable (`bind:value`). An unbound `value` is overridden locally on change, as `value` is in select-base; `value` with `onValueChange` still works. A binding that starts `undefined` is written on the first pick too, as in select-base (the primitive's own `Combobox.Root` leaves such a binding alone).
- `createLabel` returns a string or a snippet, and `ComboboxEmpty` `allSelected` is a string or a snippet, for ReactNode.
- A chip's slide to its new place is `layoutPosition` (motion's `layout="position"`), for upstream's `layout`: a chip never changes size. A leaving chip stops taking pointer events as its exit starts, where upstream's exit target sets `pointerEvents: "none"`.
- `ref` is bindable (`bind:ref`) on every part, for forwardRef. `ComboboxInput` and `ComboboxChips` bind the text input, as upstream forwards their ref to it.

## command-menu

- `CommandMenuList`'s `renderItem` is a snippet that takes the item and its index (`{#snippet renderItem(item, index)}`), for upstream's render function.
- `CommandMenuDialog`'s `shortcutScope` is a getter for the element (`shortcutScope={() => scope}`), for upstream's ref.
- `CommandMenu`'s `query` is also bindable (`bind:query`), as other controlled values are (PORTING.md).
- `useIsMac()` returns a getter (`$derived.by(useIsMac())`). There is no store snapshot that tells hydration from a client render, so every reader draws `CommandMenuPlatform`'s guess (⌘ without one) until the first effect after it mounts, then the platform; effects run before the browser paints, so a client-only render never shows the guess.

## date-picker-base

- `value`, `open`, `time` and `timeRange` are bindable (`bind:value`, `bind:open`, `bind:time`, `bind:timeRange`). An unbound value is overridden locally on change, as every bindable prop here; `onValueChange`, `onOpenChange`, `onTimeChange` and `onTimeRangeChange` still fire.
- A time field shows when `time` or `defaultTime` (`timeRange` or `defaultTimeRange`) is anything but `undefined`, `null` included. Upstream checks whether the key is passed, which a Svelte component can't see.
- `className` is `class`.
- The core's `Popover` prop is a Svelte component: its `anchor` is a snippet that gets the trigger props to spread, and `anchorRef` and `liveRef` are getters, for React's element and ref objects.
- The clock (`now`, for this year's labels, typed dates and past time slots) is read again on each open and on each press or focus inside the picker; upstream reads it on every render.
- Its own copy of `use-popup-exit.svelte.ts`, as the dropdown's (tests/popup-exit-sync.node.test.ts keeps them identical).

## day-picker (new item)

- Svelte port of react-day-picker v10.0.2 (MIT, notice in `day-picker/index.ts`), standing in for upstream's `@daypicker/react` dependency, which is React-only. It ships as a `registry:lib` item that `calendar` depends on; its date math (`classes`, `helpers`, `utils`, `formatters`, `labels`) is copied unchanged and its tests are ported under `tests/day-picker/`.
- `className` and `classNames` keep react-day-picker's names except the root's `class`; `style` and `styles` take CSS declaration strings, for CSSProperties.
- `components` takes Svelte components and `footer` a string or a snippet, for ReactNodes. Day event handlers get DOM events.
- DayPicker's own `animate` prop is not ported. Calendar, its only user here, keeps it off as upstream does and draws its own month transition.
- Only the `en-US` locale ships; pass any other date-fns `Locale` in `locale`, as with react-day-picker's own.

## calendar

- `selected` is bindable (`bind:selected`). Without `onSelect` a pick writes it back; with `onSelect` the parent owns it, as upstream's controlled calendar.
- `dayDetail` returns the detail's text (a string or number, or null for none), and `dayDetailContent`, a snippet that gets the text and the date, draws it, for the ReactNode upstream's function returns.
- The month leaving on a month change is a copy of its last frame (inert and hidden from screen readers), where AnimatePresence keeps the old React element: Svelte re-renders the panel for the new month before the exit could run.

## queued-stack

- One `.tsx` becomes `queued-stack.svelte` and `queued-stack.svelte.ts` (constants, `useQueueCardHeight`, `collapsedStackHeight`, the props), re-exported from `index.ts`. `QueuedStackProps` is exported as a type.
- `useQueueCardHeight()` returns a getter, read in an effect or the template so it follows the size step.
- The Edit, Remove and Collapse buttons chain the Tooltip trigger's handlers after their own (Radix's Slot order), without `mergeProps`.
- The queued→sent morph uses the motion adapter's `layoutId` (see motion).

## data-table

- `@tanstack/table-core` stands in for `@tanstack/react-table`, the same TanStack Table 8.21 with no React layer. `createSvelteTable` (`create-table.svelte.ts`) is the adapter in place of `useReactTable`: the table object is one for its whole life and `getState()` and the row models are read reactively.
- `useDataTable` takes a getter for its options (`useDataTable(() => ({ data, columns }))`), so a new `data` array reaches the table; keep `columns` in a constant. `useFilters` takes a getter for the table. `useUndoableRows` returns a live object: read `rows` and the flags off it where they are used.
- A column's `header` and `cell` return text, `renderComponent(Component, props)` or `renderSnippet(snippet, value)`, drawn by `FlexRender`, for JSX and `flexRender`. `FlexRender`, `renderComponent` and `renderSnippet` are exported beside upstream's names.
- `rowActionsColumn(items)` takes a snippet that gets the row (`{#snippet items(row)}`), and `meta.rowMenu` is that snippet, for upstream's function returning nodes. `DataTableEmpty`'s `title` and `description` are a string or a snippet and `action` a snippet, for ReactNode.
- `className` is `class` on every part; a column's `meta.className` keeps its name, as it is data TanStack carries.
- The pinned columns' rules go in a `<style>` in `<svelte:head>`, for React's hoisted `<style href>`; the CSS is a module constant.
- The selection bar is portalled to `document.body` with an attachment, for `createPortal`. React's portal event bubbling is not reproduced: nothing outside the bar listens for its events.
- The Columns menu's drag uses the motion adapter's `reorderGroup` with `dragControls()`, `dragListener: false`, `dragConstraints` and `release` (see motion), for `Reorder.Item` with `useDragControls`.

## motion (data-table additions)

- `reorderGroup`'s items take `dragListener`, `dragControls` (from `dragControls()`, whose `start(event)` begins a drag from a handle), `dragConstraints` (a getter for the element that bounds the drag), `release` (the spring back into the slot, in place of the default inertia) and `onDragEnd`, as `Reorder.Item`'s props of the same names.

## docs site (icons)

- The site's icon switcher has no Untitled UI set (its icons stay out of this port). The site opens on Fluid, as upstream's does.
- The starter's slug baseline keeps `lucide` icons where upstream's keeps `untitledui`: each is the set the port's slugs were cut against before Fluid, so a shared `default` link installs what it did.
- The Icons page leaves out `CtaTile`, which only the icon site draws.

## docs site (data-table)

- The home tile's Primitives column reads "Base UI" where upstream reads "Radix + Base UI": this port ships only the Base UI flavor.
- The docs page's interactive Playground is not ported (the site's other playgrounds are not either); every other section is, with the keyboard table and the API reference.

## docs site (sidebar state)

- The site is prerendered, so its layout can't read the `sidebar_state` cookie on the server as upstream's does. A head script marks `<html data-sidebar="collapsed">` from the cookie before the first paint, a rule in `app.css` holds the rail at 0px while the mark is there, and the layout reads the cookie as it initializes in the browser and drops the mark.

## docs site (starter)

- The starter's "Copy install prompt" scaffolds a SvelteKit app in three commands (`sv create`, `shadcn-svelte init` with every answer as a flag, then `shadcn-svelte add` of `r/starter/<slug>.json`), where upstream's is one `shadcn create`: shadcn-svelte has no `create`. The starter and setup payloads are `registry:block`s (upstream: `registry:base` with a components.json config, and `registry:item`).
- The starter writes `src/app.html` (the accent and font classes on `<html>`), `src/routes/+layout.svelte` (Inter's opsz axis from `@fontsource-variable/inter`, for next/font) and its theme through mode-watcher (for next-themes). Its app shell is the sidebar-app block's own files, where upstream generates them from the sidebar playground's default preset. No analytics on the copy.
