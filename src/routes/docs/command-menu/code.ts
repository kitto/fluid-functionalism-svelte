// Ported from mickadesign/fluid-functionalism app/docs/command-menu/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import {
    CommandMenu, CommandMenuInput, CommandMenuList, CommandMenuEmpty,
  } from '$lib/components/ui/command-menu';
  import { Plus, Search, Moon, Home, Inbox, Calendar } from '@lucide/svelte';

  // Items are data. \`group\` is the heading a row lists under.
  const items = [
    { value: 'new-file', label: 'New file', icon: Plus, group: 'Actions' },
    { value: 'search', label: 'Search everywhere', icon: Search, group: 'Actions' },
    { value: 'theme', label: 'Toggle dark mode', icon: Moon, group: 'Actions' },
    { value: 'home', label: 'Home', icon: Home, group: 'Go to' },
    { value: 'inbox', label: 'Inbox', icon: Inbox, group: 'Go to' },
    { value: 'calendar', label: 'Calendar', icon: Calendar, group: 'Go to' },
  ];
</script>

<!-- Inline: the panel is yours, the menu fills it -->
<div class="h-[360px] w-[520px] overflow-hidden rounded-xl border border-border">
  <CommandMenu {items} onSelect={(item) => run(item)}>
    <CommandMenuInput placeholder="Type a command or search…" />
    <CommandMenuList>
      <CommandMenuEmpty>No results.</CommandMenuEmpty>
    </CommandMenuList>
  </CommandMenu>
</div>`;

export const detailsCode = `<script lang="ts">
  const items = [
    // description: text after the label, 1 contrast step lower. shortcut:
    // caps at the trailing edge, display only. keywords: extra filter terms.
    {
      value: 'new-file', label: 'New file', description: 'Blank document',
      icon: Plus, shortcut: 'mod+n', keywords: ['create', 'document'], group: 'Actions',
    },
    {
      value: 'theme', label: 'Toggle dark mode', description: 'System, light, or dark',
      icon: Moon, shortcut: 'mod+shift+l', group: 'Actions',
    },
    { value: 'settings', label: 'Settings', icon: Settings, shortcut: 'mod+,', group: 'Go to' },
    // disabled: listed, greyed, skipped by the arrows and the pointer.
    { value: 'export', label: 'Export as PDF', description: 'Pro plan', icon: Image, group: 'Actions', disabled: true },
  ];
</script>

<CommandMenu {items} onSelect={run}>
  <CommandMenuInput />
  <CommandMenuList>
    <CommandMenuEmpty>No results.</CommandMenuEmpty>
  </CommandMenuList>
</CommandMenu>`;

export const suggestionsCode = `<!-- suggestions: values listed first, under "Suggestions", while nothing
     is typed. A suggested row leaves its own group, so nothing repeats. -->
<CommandMenu
  {items}
  suggestions={['calendar', 'new-file', 'settings']}
  suggestionsLabel="Recent"
  onSelect={run}
>
  <CommandMenuInput />
  <CommandMenuList>
    <CommandMenuEmpty>No results.</CommandMenuEmpty>
  </CommandMenuList>
</CommandMenu>`;

export const tabsCode = `<script lang="ts">
  import {
    CommandMenu, CommandMenuInput, CommandMenuTabs, CommandMenuList, CommandMenuEmpty,
  } from '$lib/components/ui/command-menu';

  let tab = $state('all');
  // The tabs are your state; derive the rows from them. ← and → in the
  // field switch tabs, wrapping.
  const visible = $derived(tab === 'all' ? items : items.filter((item) => item.group === tab));
</script>

<CommandMenu items={visible} onSelect={run}>
  <CommandMenuInput />
  <CommandMenuTabs
    tabs={[
      { value: 'all', label: 'All' },
      { value: 'Actions', label: 'Actions' },
      { value: 'Go to', label: 'Go to' },
      { value: 'Help', label: 'Help' },
    ]}
    value={tab}
    onValueChange={(value) => (tab = value)}
  />
  <CommandMenuList>
    <CommandMenuEmpty>No results.</CommandMenuEmpty>
  </CommandMenuList>
</CommandMenu>`;

export const filtersCode = `<script lang="ts">
  import {
    CommandMenu, CommandMenuInput, CommandMenuFilters, CommandMenuList, CommandMenuEmpty,
  } from '$lib/components/ui/command-menu';
  import { Select, SelectTrigger, SelectContent, SelectItem } from '$lib/components/ui/select';

  let type = $state('all');
  let sort = $state('default');
  const visible = $derived.by(() => {
    const rows = type === 'all' ? items : items.filter((item) => item.group === type);
    return sort === 'az' ? [...rows].sort((a, b) => a.label.localeCompare(b.label)) : rows;
  });
</script>

<!-- CommandMenuFilters: a compact, borderless row under the field.
     Compose borderless Selects or ghost Buttons; the list's divider closes it. -->
<CommandMenu items={visible} onSelect={run}>
  <CommandMenuInput />
  <CommandMenuFilters>
    <Select value={type} onValueChange={(v) => (type = v)}>
      <SelectTrigger variant="borderless" />
      <SelectContent>
        <SelectItem value="all" index={0}>All types</SelectItem>
        <SelectItem value="Actions" index={1}>Actions</SelectItem>
        <SelectItem value="Go to" index={2}>Go to</SelectItem>
        <SelectItem value="Help" index={3}>Help</SelectItem>
      </SelectContent>
    </Select>
    <Select value={sort} onValueChange={(v) => (sort = v)}>
      <SelectTrigger variant="borderless" />
      <SelectContent>
        <SelectItem value="default" index={0}>Default order</SelectItem>
        <SelectItem value="az" index={1}>A to Z</SelectItem>
      </SelectContent>
    </Select>
  </CommandMenuFilters>
  <CommandMenuList>
    <CommandMenuEmpty>No results.</CommandMenuEmpty>
  </CommandMenuList>
</CommandMenu>`;

export const dialogCode = `<script lang="ts">
  import {
    CommandMenuDialog, CommandMenu, CommandMenuInput, CommandMenuList,
    CommandMenuEmpty, CommandMenuShortcut,
  } from '$lib/components/ui/command-menu';
  import { Button } from '$lib/components/ui/button';

  let open = $state(false);
</script>

<Button variant="secondary" onclick={() => (open = true)}>
  Open <CommandMenuShortcut keys="mod+k" />
</Button>

<!-- shortcut toggles the dialog from anywhere on the page. Default "mod+k":
     ⌘K on a Mac, Ctrl+K elsewhere. Pass null to bind nothing. A pick closes
     the dialog (closeOnSelect on CommandMenu). -->
<CommandMenuDialog {open} onOpenChange={(next) => (open = next)} shortcut="mod+k">
  <CommandMenu {items} suggestions={['calendar', 'new-file']} onSelect={run}>
    <CommandMenuInput />
    <CommandMenuList>
      <CommandMenuEmpty>No results.</CommandMenuEmpty>
    </CommandMenuList>
  </CommandMenu>
</CommandMenuDialog>`;

export const footerCode = `<script lang="ts">
  import {
    CommandMenu, CommandMenuInput, CommandMenuList, CommandMenuEmpty, CommandMenuFooter,
  } from '$lib/components/ui/command-menu';
</script>

<!-- Default hints follow the menu: Select ↑↓, Tabs ← → when tabs are
     mounted, Close Esc in a dialog, and at the trailing edge the highlighted
     row's action ↵ (its label, unless the item sets action). Pass hints, or
     children, to replace. -->
<CommandMenu {items} onSelect={run}>
  <CommandMenuInput />
  <CommandMenuList>
    <CommandMenuEmpty>No results.</CommandMenuEmpty>
  </CommandMenuList>
  <CommandMenuFooter />
</CommandMenu>

<CommandMenuFooter
  hints={[
    { label: 'Select', keys: ['up', 'down'] },
    { label: 'Open', keys: 'enter' },
    { label: 'Open menu', keys: 'mod+k' },
  ]}
/>`;

export const customRowsCode = `<script lang="ts">
  import {
    CommandMenu, CommandMenuInput, CommandMenuList, CommandMenuItem,
  } from '$lib/components/ui/command-menu';
</script>

<!-- renderItem: one CommandMenuItem per visible row. Props set here override
     the item's data; children replace the label and description. -->
<CommandMenu {items} onSelect={run}>
  <CommandMenuInput />
  <CommandMenuList>
    {#snippet renderItem(item)}
      <CommandMenuItem value={item.value}>
        <span class="flex min-w-0 flex-1 items-baseline gap-2">
          <span class="truncate">{item.label}</span>
          <span class="truncate text-muted-foreground">{item.group}</span>
        </span>
      </CommandMenuItem>
    {/snippet}
    <CommandMenuEmpty>No results.</CommandMenuEmpty>
  </CommandMenuList>
</CommandMenu>`;
