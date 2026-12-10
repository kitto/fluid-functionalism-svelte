// Ported from mickadesign/fluid-functionalism app/docs/button/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const variantsCode = `<script lang="ts">
  import { Button } from '$lib/components/ui/button';
</script>

<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="tertiary">Tertiary</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="destructive">Delete</Button>

<!-- Full width: w-full stretches a button to its container. A w-fit
     container hugs the row above, so the column shares its width. -->
<div class="flex w-fit flex-col gap-8">
  <div class="flex items-center gap-2"><!-- the 5 buttons above --></div>
  <div class="flex flex-col gap-2">
    <Button variant="primary" class="w-full">Primary</Button>
    <Button variant="secondary" class="w-full">Secondary</Button>
    <Button variant="tertiary" class="w-full">Tertiary</Button>
    <Button variant="ghost" class="w-full">Ghost</Button>
    <Button variant="destructive" class="w-full">Delete</Button>
  </div>
</div>`;

export const iconsCode = `<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Plus, ArrowRight, Search } from '@lucide/svelte';
</script>

<Button leadingIcon={Plus}>Create</Button>
<Button variant="secondary" trailingIcon={ArrowRight}>Next</Button>
<Button variant="tertiary" leadingIcon={Search} trailingIcon={ArrowRight}>
  Search
</Button>`;

export const shortcutCode = `<script lang="ts">
  import { Button } from '$lib/components/ui/button';
</script>

<!-- The caps take a trailing icon's tighter right padding. They only
     show the keys: bind them yourself. -->
<Button shortcut="⌘↵">Add</Button>
<Button variant="secondary" shortcut="⌘K">Search</Button>
<Button variant="tertiary" shortcut={['Ctrl', 'S']}>Save</Button>`;

export const loadingCode = `<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Loader } from '@lucide/svelte';
</script>

<Button loading>Loading</Button>
<Button variant="secondary" loading leadingIcon={Loader}>Saving</Button>
<Button disabled>Disabled</Button>`;
