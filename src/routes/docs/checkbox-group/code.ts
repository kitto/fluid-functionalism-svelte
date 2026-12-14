// Ported from mickadesign/fluid-functionalism app/docs/checkbox-group/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import { CheckboxGroup, CheckboxItem } from '$lib/components/ui/checkbox-group';

  const items = ['Apples', 'Bananas', 'Cherries', 'Dates'];
  const checked = new SvelteSet([0]);
</script>

<CheckboxGroup checkedIndices={checked}>
  {#each items as label, i (label)}
    <CheckboxItem
      index={i}
      {label}
      checked={checked.has(i)}
      onToggle={() => {
        if (checked.has(i)) checked.delete(i);
        else checked.add(i);
      }}
    />
  {/each}
</CheckboxGroup>`;
