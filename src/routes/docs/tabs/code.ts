// Ported from mickadesign/fluid-functionalism app/docs/tabs/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples are Svelte, kept out of the page where Vite's dependency scan would read
// their imports.

export const basicCode = `<script lang="ts">
  import { Tabs, TabsItem, TabsPanel } from '$lib/components/ui/tabs';

  const tabs = ['Teamspaces', 'Recents', 'Favorites', 'Shared'];
  let selected = $state(0);
</script>

<Tabs idPrefix="demo" selectedIndex={selected} onSelect={(i) => (selected = i)}>
  {#each tabs as label, i (label)}
    <TabsItem index={i} {label} />
  {/each}
</Tabs>
{#each tabs as label, i (label)}
  <TabsPanel index={i} selectedIndex={selected} idPrefix="demo">
    <p>{label} content</p>
  </TabsPanel>
{/each}`;

export const iconsCode = `<script lang="ts">
  import { Tabs, TabsItem, TabsPanel } from '$lib/components/ui/tabs';
  import { SquareLibrary, Clock, Star, Users } from '@lucide/svelte';

  const tabs = [
    { icon: SquareLibrary, label: 'Teamspaces' },
    { icon: Clock, label: 'Recents' },
    { icon: Star, label: 'Favorites' },
    { icon: Users, label: 'Shared' },
  ];
  let selected = $state(0);
</script>

<Tabs idPrefix="demo" selectedIndex={selected} onSelect={(i) => (selected = i)}>
  {#each tabs as tab, i (tab.label)}
    <TabsItem index={i} icon={tab.icon} label={tab.label} />
  {/each}
</Tabs>
{#each tabs as tab, i (tab.label)}
  <TabsPanel index={i} selectedIndex={selected} idPrefix="demo">
    <p>{tab.label} content</p>
  </TabsPanel>
{/each}`;

export const activeLabelCode = `<script lang="ts">
  import { Tabs, TabsItem } from '$lib/components/ui/tabs';
  import { SquareLibrary, Clock, Star, Users } from '@lucide/svelte';

  const tabs = [
    { icon: SquareLibrary, label: 'Teamspaces' },
    { icon: Clock, label: 'Recents' },
    { icon: Star, label: 'Favorites' },
    { icon: Users, label: 'Shared' },
  ];
  let selected = $state(0);
</script>

<Tabs activeLabel idPrefix="demo" selectedIndex={selected} onSelect={(i) => (selected = i)}>
  {#each tabs as tab, i (tab.label)}
    <TabsItem index={i} icon={tab.icon} label={tab.label} />
  {/each}
</Tabs>`;
