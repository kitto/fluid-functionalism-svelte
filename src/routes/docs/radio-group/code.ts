// Ported from mickadesign/fluid-functionalism app/docs/radio-group/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { RadioGroup, RadioItem } from '$lib/components/ui/radio-group';

  const options = ['Option A', 'Option B', 'Option C'];
  let selected = $state(0);
</script>

<RadioGroup selectedIndex={selected}>
  {#each options as label, i (label)}
    <RadioItem
      index={i}
      {label}
      selected={selected === i}
      onSelect={() => (selected = i)}
    />
  {/each}
</RadioGroup>`;
