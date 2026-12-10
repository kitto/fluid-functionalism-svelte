// Ported from mickadesign/fluid-functionalism app/docs/color-picker/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { ColorPicker } from '$lib/components/ui/color-picker';
</script>

<ColorPicker defaultValue="#6B97FF" />`;

export const popoverCode = `<script lang="ts">
  import { ColorPickerPopover } from '$lib/components/ui/color-picker';
</script>

<ColorPickerPopover
  triggerLabel="Fill"
  defaultValue="#6B97FF"
/>`;

export const swatchesCode = `<script lang="ts">
  import { ColorPicker } from '$lib/components/ui/color-picker';
</script>

<ColorPicker
  defaultValue="#6B97FF"
  swatches={[
    "#000000",
    "#FFFFFF",
    "#FF3B30",
    "#F0F0F0",
    "#E5E5E5",
    "#D0D0D0",
    "rgba(0,0,0,0.5)",
  ]}
/>`;

export const oklchCode = `<script lang="ts">
  import { ColorPicker } from '$lib/components/ui/color-picker';
</script>

<ColorPicker defaultFormat="oklch" defaultValue="#6B97FF" />`;

export const controlledCode = `<script lang="ts">
  import { ColorPicker } from '$lib/components/ui/color-picker';

  let color = $state("#6B97FF");
</script>

<ColorPicker bind:value={color} />
<p>Current: {color}</p>`;

export const removeCode = `<script lang="ts">
  import { ColorPickerPopover } from '$lib/components/ui/color-picker';

  let color = $state<string | null>("#6B97FF");
</script>

{#if color}
  <ColorPickerPopover
    triggerLabel="Fill"
    triggerShowRemove
    onTriggerRemove={() => (color = null)}
    value={color}
    onValueChange={(v) => (color = v)}
  />
{:else}
  <button onclick={() => (color = "#6B97FF")}>+ Add fill</button>
{/if}`;
