// Ported from mickadesign/fluid-functionalism app/docs/tooltip/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it. The trigger is a snippet that spreads the props it receives onto its element.

export const basicCode = `<script lang="ts">
  import { Tooltip } from '$lib/components/ui/tooltip';
</script>

<Tooltip content="Save your changes">
  {#snippet children(props)}
    <button {...props}>Hover me</button>
  {/snippet}
</Tooltip>`;

export const placementCode = `<script lang="ts">
  import { Tooltip } from '$lib/components/ui/tooltip';
</script>

<Tooltip content="Top" side="top">...</Tooltip>
<Tooltip content="Right" side="right">...</Tooltip>
<Tooltip content="Bottom" side="bottom">...</Tooltip>
<Tooltip content="Left" side="left">...</Tooltip>`;

export const richCode = `<script lang="ts">
  import { Tooltip } from '$lib/components/ui/tooltip';
  import { fontWeights } from '$lib/font-weight';
</script>

<Tooltip>
  {#snippet content()}
    <div class="flex flex-col">
      <span style:font-variation-settings={fontWeights.semibold}>Save changes</span>
      <span class="text-muted-foreground">Updates the draft on every device</span>
    </div>
  {/snippet}
  {#snippet children(props)}
    <button {...props}>Save</button>
  {/snippet}
</Tooltip>`;

export const shortcutCode = `<!-- The shortcut prop adds key caps after the label. The bubble keeps the
     height of a plain tooltip, so it glides in a group like any other. -->

<TooltipGroup>
  <Tooltip content="Save" shortcut="⌘S">
    {#snippet children(props)}<Button {...props}>Save</Button>{/snippet}
  </Tooltip>
  <Tooltip content="Close" shortcut="Esc">
    {#snippet children(props)}<Button variant="secondary" {...props}>Close</Button>{/snippet}
  </Tooltip>
</TooltipGroup>`;

export const groupCode = `<!-- One bubble for the whole row: after the first tooltip opens, it glides
     from trigger to trigger and changes label instead of closing and reopening. -->

<TooltipGroup>
  <Tooltip content="Filter">
    {#snippet children(props)}
      <Button variant="ghost" size="icon" aria-label="Filter" {...props}><ListFilter /></Button>
    {/snippet}
  </Tooltip>
  <Tooltip content="Columns">
    {#snippet children(props)}
      <Button variant="ghost" size="icon" aria-label="Columns" {...props}><SlidersHorizontal /></Button>
    {/snippet}
  </Tooltip>
  <Tooltip content="Search components">
    {#snippet children(props)}
      <Button variant="ghost" size="icon" aria-label="Search components" {...props}><Search /></Button>
    {/snippet}
  </Tooltip>
</TooltipGroup>`;

export const groupVerticalCode = `<!-- A vertical toolbar: the same group, with the tooltips on the side.
     The bubble glides down the column and changes width with each label. -->

<div class="flex flex-col gap-1">
  <TooltipGroup>
    <Tooltip content="Select" side="right">
      {#snippet children(props)}
        <Button variant="ghost" size="icon" aria-label="Select" {...props}><MousePointer2 /></Button>
      {/snippet}
    </Tooltip>
    <Tooltip content="Draw" side="right">
      {#snippet children(props)}
        <Button variant="ghost" size="icon" aria-label="Draw" {...props}><Pencil /></Button>
      {/snippet}
    </Tooltip>
    <Tooltip content="Rectangle" side="right">
      {#snippet children(props)}
        <Button variant="ghost" size="icon" aria-label="Rectangle" {...props}><Square /></Button>
      {/snippet}
    </Tooltip>
    <Tooltip content="Text" side="right">
      {#snippet children(props)}
        <Button variant="ghost" size="icon" aria-label="Text" {...props}><Type /></Button>
      {/snippet}
    </Tooltip>
  </TooltipGroup>
</div>`;

export const delayCode = `<script lang="ts">
  import { Tooltip } from '$lib/components/ui/tooltip';
</script>

<Tooltip content="Instant" delayDuration={0}>...</Tooltip>
<Tooltip content="Slow" delayDuration={500}>...</Tooltip>`;

export const followCursorCode = `<!-- For tall or wide triggers, a centered tooltip sits far from the
     pointer — followCursor tracks it along one axis while the other stays
     anchored by \`side\`. The Sidebar's rail handle uses followCursor="y". -->

<Tooltip content="Following x" side="top" followCursor="x">
  {#snippet children(props)}<div class="h-12 w-64 …" {...props}></div>{/snippet}
</Tooltip>

<Tooltip content="Following y" side="right" followCursor="y">
  {#snippet children(props)}<div class="h-40 w-12 …" {...props}></div>{/snippet}
</Tooltip>`;
