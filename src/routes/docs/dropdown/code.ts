// Ported from mickadesign/fluid-functionalism app/docs/dropdown/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

const SCRIPT = `<script lang="ts">`;

const END = `</script>`;

export const basicCode = `${SCRIPT}
  import { Dropdown } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { SquareLibrary, Clock, Star, Users, Lock } from '@lucide/svelte';

  const items = [
    { icon: SquareLibrary, label: 'Teamspaces' },
    { icon: Clock, label: 'Recents' },
    { icon: Star, label: 'Favorites' },
    { icon: Users, label: 'Shared' },
    { icon: Lock, label: 'Private' },
  ];
  let selected = $state<number | null>(0);
${END}

<Dropdown checkedIndex={selected ?? undefined}>
  {#each items as item, i (item.label)}
    <MenuItem
      index={i}
      icon={item.icon}
      label={item.label}
      checked={selected === i}
      onSelect={() => (selected = selected === i ? null : i)}
    />
  {/each}
</Dropdown>`;

export const groupsCode = `${SCRIPT}
  import { Dropdown, DropdownLabel, DropdownSeparator } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Mail, Bell, Shield, Settings, Palette, Monitor } from '@lucide/svelte';
${END}

<Dropdown>
  <DropdownLabel>Account</DropdownLabel>
  <MenuItem index={0} icon={Mail} label="Email" />
  <MenuItem index={1} icon={Bell} label="Notifications" />
  <MenuItem index={2} icon={Shield} label="Privacy" />
  <DropdownSeparator />
  <DropdownLabel>Appearance</DropdownLabel>
  <MenuItem index={3} icon={Settings} label="General" />
  <MenuItem index={4} icon={Palette} label="Theme" />
  <MenuItem index={5} icon={Monitor} label="Display" />
</Dropdown>`;

export const triggeredCode = `${SCRIPT}
  import { DropdownMenu, DropdownTrigger, DropdownContent } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Button } from '$lib/components/ui/button';
  import { SquareLibrary, Clock, Star, Users, Lock } from '@lucide/svelte';

  const items = [
    { icon: SquareLibrary, label: 'Teamspaces' },
    { icon: Clock, label: 'Recents' },
    { icon: Star, label: 'Favorites' },
    { icon: Users, label: 'Shared' },
    { icon: Lock, label: 'Private' },
  ];
  let view = $state(0);
${END}

<DropdownMenu>
  <DropdownTrigger>
    {#snippet render(props)}<Button variant="ghost" {...props}>Open menu</Button>{/snippet}
  </DropdownTrigger>
  <DropdownContent checkedIndex={view}>
    {#each items as item, i (item.label)}
      <MenuItem
        index={i}
        icon={item.icon}
        label={item.label}
        checked={view === i}
        onSelect={() => (view = i)}
      />
    {/each}
  </DropdownContent>
</DropdownMenu>`;

export const submenuCode = `${SCRIPT}
  import {
    DropdownMenu, DropdownTrigger, DropdownContent,
    DropdownSub, DropdownSubTrigger, DropdownSubContent,
  } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Button } from '$lib/components/ui/button';
  import { Folder, Link, Mail, Pencil } from '@lucide/svelte';

  const FOLDERS = ['Inbox', 'Design', 'Engineering', 'Marketing', 'Archive'];
${END}

<DropdownMenu>
  <DropdownTrigger>
    {#snippet render(props)}<Button variant="ghost" {...props}>Q3 report.pdf</Button>{/snippet}
  </DropdownTrigger>
  <DropdownContent>
    <DropdownSub>
      <DropdownSubTrigger index={0} icon={Folder} label="Move to" />
      <DropdownSubContent>
        {#each FOLDERS as folder, i (folder)}
          <MenuItem index={i} label={folder} onSelect={() => move(folder)} />
        {/each}
      </DropdownSubContent>
    </DropdownSub>
    <DropdownSub>
      <DropdownSubTrigger index={1} icon={Link} label="Share" />
      <DropdownSubContent>
        <MenuItem index={0} icon={Link} label="Copy link" onSelect={copyLink} />
        <MenuItem index={1} icon={Mail} label="Email" onSelect={email} />
      </DropdownSubContent>
    </DropdownSub>
    <MenuItem index={2} icon={Pencil} label="Rename" onSelect={rename} />
  </DropdownContent>
</DropdownMenu>`;

export const multipleCode = `${SCRIPT}
  import { DropdownMenu, DropdownTrigger, DropdownContent } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Button } from '$lib/components/ui/button';

  const STATUSES = ['Open', 'In progress', 'In review', 'Blocked', 'Done', 'Archived'];
  let checked = $state<number[]>([0, 1, 2]);
  const toggle = (i: number) =>
    (checked = checked.includes(i) ? checked.filter((x) => x !== i) : [...checked, i]);
${END}

<!-- checkedIndices turns rows into checkbox items that keep the menu open,
     and contiguous checked rows share one merged background. -->
<DropdownMenu>
  <DropdownTrigger>
    {#snippet render(props)}<Button variant="ghost" {...props}>Status</Button>{/snippet}
  </DropdownTrigger>
  <DropdownContent checkedIndices={checked}>
    {#each STATUSES as s, i (s)}
      <MenuItem index={i} label={s} checked={checked.includes(i)} onSelect={() => toggle(i)} />
    {/each}
  </DropdownContent>
</DropdownMenu>`;

export const searchableCode = `${SCRIPT}
  import {
    DropdownMenu, DropdownTrigger, DropdownContent, DropdownSearch, DropdownEmpty,
  } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Button } from '$lib/components/ui/button';
  import { ChevronDown } from '@lucide/svelte';

  const LANGUAGES = ['Auto detect', 'Albanian (Albania)', 'Arabic', 'Bengali' /* … */];
  let language = $state('Auto detect');
  let query = $state('');

  // Filter the rows you render; the popup re-indexes from 0 each time.
  const matches = $derived(
    LANGUAGES.filter((l) => l.toLowerCase().includes(query.toLowerCase())),
  );
${END}

<DropdownMenu>
  <DropdownTrigger>
    {#snippet render(props)}
      <Button variant="ghost" trailingIcon={ChevronDown} {...props}>{language}</Button>
    {/snippet}
  </DropdownTrigger>
  <DropdownContent checkedIndex={matches.indexOf(language)}>
    <DropdownSearch value={query} onValueChange={(v) => (query = v)} placeholder="Search languages" />
    {#each matches as l, i (l)}
      <MenuItem index={i} label={l} checked={language === l} onSelect={() => (language = l)} />
    {/each}
    {#if matches.length === 0}<DropdownEmpty>No languages found</DropdownEmpty>{/if}
  </DropdownContent>
</DropdownMenu>`;

export const searchableMultipleCode = `${SCRIPT}
  import {
    DropdownMenu, DropdownTrigger, DropdownContent, DropdownSearch, DropdownEmpty,
  } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Button } from '$lib/components/ui/button';

  const LABELS = ['Bug', 'Feature', 'Docs', 'Design', 'Performance' /* … */];
  let labels = $state<string[]>(['Bug', 'Design']);
  let query = $state('');
  const matches = $derived(LABELS.filter((l) => l.toLowerCase().includes(query.toLowerCase())));
  const toggle = (l: string) =>
    (labels = labels.includes(l) ? labels.filter((x) => x !== l) : [...labels, l]);
${END}

<!-- Both checked rows and indices are read off the FILTERED list. -->
<DropdownMenu>
  <DropdownTrigger>
    {#snippet render(props)}<Button variant="ghost" {...props}>Labels · {labels.length}</Button>{/snippet}
  </DropdownTrigger>
  <DropdownContent checkedIndices={matches.flatMap((l, i) => (labels.includes(l) ? [i] : []))}>
    <DropdownSearch value={query} onValueChange={(v) => (query = v)} placeholder="Search labels" />
    {#each matches as l, i (l)}
      <MenuItem index={i} label={l} checked={labels.includes(l)} onSelect={() => toggle(l)} />
    {/each}
    {#if matches.length === 0}<DropdownEmpty>No labels found</DropdownEmpty>{/if}
  </DropdownContent>
</DropdownMenu>`;

export const creatableCode = `${SCRIPT}
  import {
    DropdownMenu, DropdownTrigger, DropdownContent, DropdownSearch, DropdownEmpty,
  } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Button } from '$lib/components/ui/button';
  import { Plus } from '@lucide/svelte';

  // The library's own components; a created row joins them.
  let components = $state(['Accordion', 'Badge', 'Button' /* … */]);
  let used = $state<string[]>(['Button', 'Combobox']);
  let query = $state('');
  const matches = $derived(components.filter((c) => c.toLowerCase().includes(query.toLowerCase())));
  const toggle = (c: string) => (used = used.includes(c) ? used.filter((x) => x !== c) : [...used, c]);

  // A create row while the query matches no label exactly. Last, after the
  // real matches, so ↑ from the search field reaches it in one press.
  const q = $derived(query.trim());
  const canCreate = $derived(q !== '' && !components.some((c) => c.toLowerCase() === q.toLowerCase()));
${END}

<DropdownMenu>
  <DropdownTrigger>
    {#snippet render(props)}<Button variant="ghost" {...props}>Components · {used.length}</Button>{/snippet}
  </DropdownTrigger>
  <DropdownContent checkedIndices={matches.flatMap((c, i) => (used.includes(c) ? [i] : []))}>
    <DropdownSearch value={query} onValueChange={(v) => (query = v)} placeholder="Search components" />
    {#each matches as c, i (c)}
      <MenuItem index={i} label={c} checked={used.includes(c)} onSelect={() => toggle(c)} />
    {/each}
    {#if canCreate}
      <MenuItem
        index={matches.length}
        icon={Plus}
        label={\`Create “\${q}”\`}
        closeOnClick={false}
        onSelect={() => {
          components = [...components, q];
          toggle(q);
          query = '';
        }}
      />
    {/if}
    {#if matches.length === 0 && !canCreate}<DropdownEmpty>No components found</DropdownEmpty>{/if}
  </DropdownContent>
</DropdownMenu>`;
