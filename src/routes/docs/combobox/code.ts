// Ported from mickadesign/fluid-functionalism app/docs/combobox/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples are Svelte, and live outside the page because Vite's dependency scan reads
// import lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import {
    Combobox, ComboboxInput, ComboboxContent,
    ComboboxList, ComboboxItem, ComboboxEmpty,
  } from '$lib/components/ui/combobox';

  const frameworks = [
    { value: 'next', label: 'Next.js' },
    { value: 'sveltekit', label: 'SvelteKit' },
    { value: 'nuxt', label: 'Nuxt' },
    { value: 'remix', label: 'Remix' },
    { value: 'astro', label: 'Astro' },
  ];
  let value = $state('');
</script>

<Combobox items={frameworks} bind:value>
  <ComboboxInput placeholder="Select a framework…" />
  <ComboboxContent>
    <ComboboxEmpty>No framework found.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(item)}
        <ComboboxItem value={item.value}>{item.label}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`;

export const iconsCode = `<script lang="ts">
  import {
    Combobox, ComboboxInput, ComboboxContent,
    ComboboxList, ComboboxItem, ComboboxEmpty,
  } from '$lib/components/ui/combobox';
  import { Users, Star, Clock, Lock, Mail, Search } from '@lucide/svelte';

  const views = [
    { value: 'shared', label: 'Shared with me', icon: Users },
    { value: 'starred', label: 'Starred', icon: Star },
    { value: 'recent', label: 'Recent', icon: Clock },
    { value: 'private', label: 'Private', icon: Lock },
    { value: 'inbox', label: 'Inbox', icon: Mail },
  ];
  let view = $state('');
</script>

<Combobox items={views} bind:value={view}>
  <ComboboxInput icon={Search} placeholder="Jump to view…" />
  <ComboboxContent>
    <ComboboxEmpty>No view matches.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(item)}
        <ComboboxItem value={item.value} icon={item.icon}>{item.label}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`;

export const multipleCode = `<script lang="ts">
  import {
    Combobox, ComboboxChips, ComboboxContent,
    ComboboxList, ComboboxItem, ComboboxEmpty,
  } from '$lib/components/ui/combobox';

  let values = $state<string[]>(['next', 'astro']);
</script>

<!-- multiple: values are string[]; ComboboxChips shows one chip per pick -->
<Combobox multiple items={frameworks} bind:value={values}>
  <ComboboxChips placeholder="Add frameworks…" />
  <ComboboxContent>
    <ComboboxEmpty>No framework found.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(item)}
        <ComboboxItem value={item.value}>{item.label}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`;

export const creatableCode = `<script lang="ts">
  import {
    Combobox, ComboboxChips, ComboboxContent,
    ComboboxList, ComboboxItem, ComboboxEmpty,
  } from '$lib/components/ui/combobox';

  // The library's own components; a created row joins them.
  let components = $state([
    { value: 'accordion', label: 'Accordion' },
    { value: 'badge', label: 'Badge' },
    { value: 'button', label: 'Button' },
    /* … */
  ]);
  let picked = $state<string[]>(['button', 'combobox']);
</script>

<!-- onCreate: the last row creates the query when no label matches it
     exactly. Add the item to \`items\` and return it to select it. -->
<Combobox
  multiple
  items={components}
  bind:value={picked}
  onCreate={(query) => {
    const item = { value: query.toLowerCase().replace(/\\s+/g, '-'), label: query };
    components = [...components, item];
    return item;
  }}
>
  <ComboboxChips placeholder="Add components…" />
  <ComboboxContent>
    <ComboboxEmpty>No component found.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(item)}
        <ComboboxItem value={item.value}>{item.label}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`;

export const hideSelectedCode = `<script lang="ts">
  import {
    Combobox, ComboboxChips, ComboboxContent,
    ComboboxList, ComboboxItem, ComboboxEmpty,
  } from '$lib/components/ui/combobox';
</script>

<!-- hideSelected: a pick leaves the list; the chip is the way back -->
<Combobox multiple hideSelected items={components} bind:value={values}>
  <ComboboxChips placeholder="Add components…" />
  <ComboboxContent>
    <ComboboxEmpty allSelected="Every component is added.">No component found.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(item)}
        <ComboboxItem value={item.value}>{item.label}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`;

export const variantsCode = `<script lang="ts">
  import {
    Combobox, ComboboxInput, ComboboxContent, ComboboxList, ComboboxItem,
  } from '$lib/components/ui/combobox';
</script>

<!-- Bordered (default): framed at rest -->
<Combobox items={frameworks}>
  <ComboboxInput variant="bordered" placeholder="Bordered" />
  …
</Combobox>

<!-- Borderless: invisible at rest -->
<Combobox items={frameworks}>
  <ComboboxInput variant="borderless" placeholder="Borderless" />
  …
</Combobox>`;

export const longListCode = `<script lang="ts">
  import {
    Combobox, ComboboxInput, ComboboxContent,
    ComboboxList, ComboboxItem, ComboboxEmpty,
  } from '$lib/components/ui/combobox';
  import { Globe } from '@lucide/svelte';

  // String items are their own value and label.
  const timezones = ['(UTC−8) Los Angeles', '(UTC−5) New York', '(UTC+0) London' /* … */];
  let tz = $state('');
</script>

<Combobox items={timezones} bind:value={tz}>
  <ComboboxInput icon={Globe} placeholder="Search timezones…" />
  <ComboboxContent>
    <ComboboxEmpty>No timezone matches.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(item)}
        <ComboboxItem value={item}>{item}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`;

export const statesCode = `<script lang="ts">
  import {
    Combobox, ComboboxInput, ComboboxContent, ComboboxList, ComboboxItem,
  } from '$lib/components/ui/combobox';
</script>

<!-- Error -->
<Combobox items={frameworks} bind:value>
  <ComboboxInput placeholder="Select a framework…" error="Pick a framework to continue." />
  …
</Combobox>

<!-- Disabled -->
<Combobox items={frameworks} disabled>
  <ComboboxInput placeholder="Disabled" />
  …
</Combobox>`;
