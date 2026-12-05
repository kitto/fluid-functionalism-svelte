// Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ 033f95e7 (the code
// samples)
// Svelte: the samples are Svelte, and live outside the components because Vite's dependency scan
// reads import lines out of a .svelte file's script as text, strings included, and $lib in a
// sample fails it.

export const FLUID_HOVER_CODE = `<!-- List.svelte -->
<script lang="ts">
  import { useFluidHover } from '$lib/hooks/use-fluid-hover.svelte';
  import { FluidHoverHighlight } from '$lib/components/ui/fluid-hover-highlight';
  import Row from './Row.svelte';

  let { rows }: { rows: string[] } = $props();

  // One list, one highlight. The hook lights the row under the cursor; the
  // highlight springs to that row's rect on spring.fast, and goes out over
  // empty space.
  let container = $state<HTMLDivElement | null>(null);
  const hover = useFluidHover(() => container);
</script>

<div bind:this={container} class="relative flex flex-col gap-0.5 p-2" {...hover.handlers}>
  <!-- The highlight reads the hook: it sits on the lit row and fades in
       fresh on every entry instead of sliding over from its last spot. -->
  <FluidHoverHighlight {hover} class="rounded-lg" />
  {#each rows as label, i (label)}
    <Row index={i} registerItem={hover.registerItem} onclick={() => open(label)}>
      {label}
    </Row>
  {/each}
</div>

<!-- Row.svelte -->
<!-- Rows are real buttons: focusable, activatable from the keyboard, announced
     by their label. The hook only lights them; it never moves focus. -->
<script lang="ts">
  import { useRegisterFluidHoverItem } from '$lib/hooks/use-fluid-hover.svelte';

  let { index, registerItem, onclick, children } = $props();
  let ref = $state<HTMLButtonElement | null>(null);
  useRegisterFluidHoverItem(() => registerItem, () => index, () => ref);
</script>

<button
  bind:this={ref}
  type="button"
  {onclick}
  class="relative z-10 flex h-9 w-full items-center px-3 text-left outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]"
>
  {@render children()}
</button>`;

export const MATH_CODE = `// useFluidHover(() => container, () => ({ nearest: true }))
// Per mouse move (coalesced to one animation frame), for every row:
const center = rect.top + rect.height / 2;
const distance = Math.abs(cursorY - center);
if (distance < closestDistance) {
  closestDistance = distance;
  nearest = index;
}

// A row the cursor is inside always wins. Otherwise the nearest center does,
// so the cursor in a gap, in the padding, or past the last row still lands.
setActiveIndex(containing ?? nearest);`;

export const AXES_CODE = `import { useFluidHover } from '$lib/hooks/use-fluid-hover.svelte';

// With nearest, the axis says how "nearest" is measured.
// "y" (default): lists. Nearest by the vertical center, top + height / 2.
useFluidHover(() => container, () => ({ nearest: true }));

// "x": strips. Nearest by the horizontal center, left + width / 2.
useFluidHover(() => container, () => ({ nearest: true, axis: 'x' }));

// "xy": grids. Nearest center by straight-line distance across rows and columns.
useFluidHover(() => container, () => ({ nearest: true, axis: 'xy' }));`;

export const COST_CODE = `import { useFluidHover, pickNearest } from '$lib/hooks/use-fluid-hover.svelte';

// The hook runs pickNearest once per animation frame: one loop over the
// cached row rects, no DOM reads per row. The meter times that same
// function on every move, with the same inputs.
const t0 = performance.now();
pickNearest({
  axis: 'y',
  point: { x: e.clientX, y: e.clientY },
  rects: hover.itemRects,
  containerRect: container.getBoundingClientRect(),
  scroll: { x: container.scrollLeft, y: container.scrollTop },
  border: { x: container.clientLeft, y: container.clientTop },
  layoutSize: { width: container.offsetWidth, height: container.offsetHeight },
});
const workPerMove = performance.now() - t0;

// The highlight is 1 element that travels on a transform: while it moves,
// its top / left / width / height are never written.`;

export const LISTS_CODE = `<SidebarGroup>
  <SidebarGroupLabel>Workspace</SidebarGroupLabel>
  <SidebarMenu>                     <!-- list 1 -->
    <SidebarMenuItem>
      <SidebarMenuButton icon={MessageCircle} aria-expanded={open} onclick={toggle} label="Chat">
        <Chevron {open} />                <!-- turns 90° while open -->
      </SidebarMenuButton>
      <SidebarMenuSub {open}>       <!-- children stay in list 1 -->
        <SidebarMenuSubItem><SidebarMenuSubButton href="#">Today</SidebarMenuSubButton></SidebarMenuSubItem>
        <SidebarMenuSubItem><SidebarMenuSubButton href="#">Yesterday</SidebarMenuSubButton></SidebarMenuSubItem>
      </SidebarMenuSub>
    </SidebarMenuItem>
    <SidebarMenuItem><SidebarMenuButton icon={Brain}>Agents</SidebarMenuButton></SidebarMenuItem>
    <SidebarMenuItem>
      <SidebarMenuButton icon={SquareLibrary} disabled>Knowledge</SidebarMenuButton>
    </SidebarMenuItem>
    <SidebarMenuItem><SidebarMenuButton icon={Play}>Runs</SidebarMenuButton></SidebarMenuItem>
  </SidebarMenu>
</SidebarGroup>

<SidebarSeparator />                <!-- a different kind of thing follows -->

<SidebarGroup>
  <SidebarGroupLabel>Account</SidebarGroupLabel>
  <SidebarMenu>                     <!-- list 2 -->
    <SidebarMenuItem><SidebarMenuButton icon={User}>Profile</SidebarMenuButton></SidebarMenuItem>
    <SidebarMenuItem><SidebarMenuButton icon={ArrowLeft}>Log out</SidebarMenuButton></SidebarMenuItem>
  </SidebarMenu>
</SidebarGroup>`;

// Svelte: the languages Shiki colors these in at build time; the rest are Svelte.
export const langs = { MATH_CODE: 'typescript', AXES_CODE: 'typescript', COST_CODE: 'typescript' };
