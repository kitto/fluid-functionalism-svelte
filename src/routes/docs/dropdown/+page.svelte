<!-- Ported from mickadesign/fluid-functionalism app/docs/dropdown/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. The Playground section waits for the playgrounds
	// (not in version 1).
	import {
		Dropdown,
		DropdownLabel,
		DropdownSeparator,
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
		DropdownSub,
		DropdownSubTrigger,
		DropdownSubContent,
		DropdownSearch,
		DropdownEmpty,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import {
		dropdownProps,
		menuItemProps,
		dropdownMenuProps,
		dropdownTriggerProps,
		dropdownContentProps,
		subProps,
		subTriggerProps,
		subContentProps,
		searchProps,
		emptyProps,
		labelProps,
		separatorProps,
	} from '#lib/docs/api/dropdown.js';

	// Escaped so the dependency scanner does not read the samples as this page's script.
	const SCRIPT = `\u003cscript lang="ts">`;
	const END = `\u003c/script>`;

	const basicCode = `${SCRIPT}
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

	const groupsCode = `${SCRIPT}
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

	const triggeredCode = `${SCRIPT}
  import { DropdownMenu, DropdownTrigger, DropdownContent } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Button } from '$lib/components/ui/button';
  // items as in Basic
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

	const submenuCode = `${SCRIPT}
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

	const multipleCode = `${SCRIPT}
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

	const searchableCode = `${SCRIPT}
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

	const searchableMultipleCode = `${SCRIPT}
  // imports as in Searchable menu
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

	const creatableCode = `${SCRIPT}
  // imports as in Searchable menu, plus Plus from '@lucide/svelte'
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

	const FOLDERS = ['Inbox', 'Design', 'Engineering', 'Marketing', 'Archive'];
	const STATUSES = ['Open', 'In progress', 'In review', 'Blocked', 'Done', 'Archived'];
	const COMPONENTS = [
		'Accordion',
		'Badge',
		'Button',
		'Card',
		'CheckboxGroup',
		'ColorPicker',
		'Combobox',
		'Dialog',
		'Dropdown',
		'InputGroup',
		'RadioGroup',
		'Select',
		'Sidebar',
		'Slider',
		'Switch',
		'Table',
		'Tabs',
	];
	const LABELS = [
		'Bug',
		'Feature',
		'Docs',
		'Design',
		'Performance',
		'Accessibility',
		'Refactor',
		'Testing',
		'Infrastructure',
		'Security',
		'Good first issue',
		'Help wanted',
	];
	const LANGUAGES = [
		'Auto detect',
		'Albanian (Albania)',
		'Arabic',
		'Bengali',
		'Chinese (Simplified)',
		'Chinese (Traditional)',
		'Czech',
		'Danish',
		'Dutch',
		'English (UK)',
		'English (US)',
		'Finnish',
		'French',
		'German',
		'Greek',
		'Hebrew',
		'Hindi',
		'Hungarian',
		'Indonesian',
		'Italian',
		'Japanese',
		'Korean',
		'Norwegian',
		'Polish',
		'Portuguese (Brazil)',
		'Portuguese (Portugal)',
		'Romanian',
		'Russian',
		'Spanish',
		'Swedish',
		'Thai',
		'Turkish',
		'Ukrainian',
		'Vietnamese',
	];

	const icons = useIcons();
	const items = $derived([
		{ icon: icons['square-library'], label: 'Teamspaces' },
		{ icon: icons.clock, label: 'Recents' },
		{ icon: icons.star, label: 'Favorites' },
		{ icon: icons.users, label: 'Shared' },
		{ icon: icons.lock, label: 'Private' },
	]);

	let selected = $state<number | null>(0);
	let view = $state(0);
	let language = $state('Auto detect');
	let statuses = $state<number[]>([0, 1, 2]);
	let labels = $state<string[]>(['Bug', 'Design']);
	let labelQuery = $state('');
	const labelMatches = $derived(
		LABELS.filter((l) => l.toLowerCase().includes(labelQuery.toLowerCase())),
	);
	const toggleLabel = (l: string) =>
		(labels = labels.includes(l) ? labels.filter((x) => x !== l) : [...labels, l]);
	const toggleStatus = (i: number) =>
		(statuses = statuses.includes(i) ? statuses.filter((x) => x !== i) : [...statuses, i]);
	let components = $state<string[]>(COMPONENTS);
	let used = $state<string[]>(['Button', 'Combobox']);
	let componentQuery = $state('');
	const componentMatches = $derived(
		components.filter((c) => c.toLowerCase().includes(componentQuery.toLowerCase())),
	);
	const toggleUsed = (c: string) =>
		(used = used.includes(c) ? used.filter((x) => x !== c) : [...used, c]);
	const componentQ = $derived(componentQuery.trim());
	const canCreateComponent = $derived(
		componentQ !== '' && !components.some((c) => c.toLowerCase() === componentQ.toLowerCase()),
	);
	let query = $state('');
	const matches = $derived(LANGUAGES.filter((l) => l.toLowerCase().includes(query.toLowerCase())));
</script>

<svelte:head>
	<title>Dropdown · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Dropdown"
	slug="dropdown"
	description="2 forms: an inline panel, or a popup on any trigger."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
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
			</Dropdown>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Groups">
		<ComponentPreview code={groupsCode}>
			<Dropdown>
				<DropdownLabel>Account</DropdownLabel>
				<MenuItem index={0} icon={icons.mail} label="Email" />
				<MenuItem index={1} icon={icons.bell} label="Notifications" />
				<MenuItem index={2} icon={icons.shield} label="Privacy" />
				<DropdownSeparator />
				<DropdownLabel>Appearance</DropdownLabel>
				<MenuItem index={3} icon={icons.settings} label="General" />
				<MenuItem index={4} icon={icons.palette} label="Theme" />
				<MenuItem index={5} icon={icons.monitor} label="Display" />
			</Dropdown>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Triggered menu">
		<p class="text-site-body text-muted-foreground">
			3 parts: <code>DropdownMenu</code>, <code>DropdownTrigger</code>,
			<code>DropdownContent</code>. Any element goes in <code>render</code>.
		</p>
		<ComponentPreview code={triggeredCode}>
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
			</DropdownMenu>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Submenus">
		<p class="text-site-body text-muted-foreground">
			Hover Move to, then cut across Share to its submenu: the highlight stays on Move to until you
			stop on another row.
		</p>
		<ComponentPreview code={submenuCode} minHeightClass="min-h-[160px]">
			<DropdownMenu>
				<DropdownTrigger>
					{#snippet render(props)}<Button variant="ghost" {...props}>Q3 report.pdf</Button
						>{/snippet}
				</DropdownTrigger>
				<DropdownContent>
					<DropdownSub>
						<DropdownSubTrigger index={0} icon={icons.folder} label="Move to" />
						<DropdownSubContent>
							{#each FOLDERS as folder, i (folder)}
								<MenuItem index={i} label={folder} onSelect={() => {}} />
							{/each}
						</DropdownSubContent>
					</DropdownSub>
					<DropdownSub>
						<DropdownSubTrigger index={1} icon={icons.link} label="Share" />
						<DropdownSubContent>
							<MenuItem index={0} icon={icons.link} label="Copy link" onSelect={() => {}} />
							<MenuItem index={1} icon={icons.mail} label="Email" onSelect={() => {}} />
						</DropdownSubContent>
					</DropdownSub>
					<MenuItem index={2} icon={icons.pencil} label="Rename" onSelect={() => {}} />
				</DropdownContent>
			</DropdownMenu>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Multiple selection">
		<p class="text-site-body text-muted-foreground">
			Pass <code>checkedIndices</code>: rows become checkboxes, the menu stays open, and touching
			picks share one background.
		</p>
		<ComponentPreview code={multipleCode} minHeightClass="min-h-[160px]">
			<DropdownMenu>
				<DropdownTrigger>
					{#snippet render(props)}<Button variant="ghost" {...props}>Status</Button>{/snippet}
				</DropdownTrigger>
				<DropdownContent checkedIndices={statuses}>
					{#each STATUSES as s, i (s)}
						<MenuItem
							index={i}
							label={s}
							checked={statuses.includes(i)}
							onSelect={() => toggleStatus(i)}
						/>
					{/each}
				</DropdownContent>
			</DropdownMenu>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Searchable menu">
		<p class="text-site-body text-muted-foreground">
			Put a <code>DropdownSearch</code> first and filter the rows you render. Type to filter, arrow down
			to a row, press Enter.
		</p>
		<ComponentPreview code={searchableCode} minHeightClass="min-h-[160px]">
			<DropdownMenu>
				<DropdownTrigger>
					{#snippet render(props)}
						<Button variant="ghost" trailingIcon={icons['chevron-down']} {...props}
							>{language}</Button
						>
					{/snippet}
				</DropdownTrigger>
				<DropdownContent checkedIndex={matches.indexOf(language)}>
					<DropdownSearch
						value={query}
						onValueChange={(v) => (query = v)}
						placeholder="Search languages"
					/>
					{#each matches as l, i (l)}
						<MenuItem
							index={i}
							label={l}
							checked={language === l}
							onSelect={() => (language = l)}
						/>
					{/each}
					{#if matches.length === 0}
						<DropdownEmpty>No languages found</DropdownEmpty>
					{/if}
				</DropdownContent>
			</DropdownMenu>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Searchable multiple selection">
		<p class="text-site-body text-muted-foreground">
			Both at once. Compute <code>checkedIndices</code> against the filtered rows; Enter toggles the focused
			row and the menu stays open.
		</p>
		<ComponentPreview code={searchableMultipleCode} minHeightClass="min-h-[160px]">
			<DropdownMenu>
				<DropdownTrigger>
					{#snippet render(props)}<Button variant="ghost" {...props}
							>Labels · {labels.length}</Button
						>{/snippet}
				</DropdownTrigger>
				<DropdownContent
					checkedIndices={labelMatches.flatMap((l, i) => (labels.includes(l) ? [i] : []))}
				>
					<DropdownSearch
						value={labelQuery}
						onValueChange={(v) => (labelQuery = v)}
						placeholder="Search labels"
					/>
					{#each labelMatches as l, i (l)}
						<MenuItem
							index={i}
							label={l}
							checked={labels.includes(l)}
							onSelect={() => toggleLabel(l)}
						/>
					{/each}
					{#if labelMatches.length === 0}
						<DropdownEmpty>No labels found</DropdownEmpty>
					{/if}
				</DropdownContent>
			</DropdownMenu>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Create from the query">
		<p class="text-site-body text-muted-foreground">
			1 extra row when nothing matches. Type a component that is not there, press ↑ to reach it,
			then Enter.
		</p>
		<ComponentPreview code={creatableCode} minHeightClass="min-h-[160px]">
			<DropdownMenu>
				<DropdownTrigger>
					{#snippet render(props)}<Button variant="ghost" {...props}
							>Components · {used.length}</Button
						>{/snippet}
				</DropdownTrigger>
				<DropdownContent
					checkedIndices={componentMatches.flatMap((c, i) => (used.includes(c) ? [i] : []))}
				>
					<DropdownSearch
						value={componentQuery}
						onValueChange={(v) => (componentQuery = v)}
						placeholder="Search components"
					/>
					{#each componentMatches as c, i (c)}
						<MenuItem
							index={i}
							label={c}
							checked={used.includes(c)}
							onSelect={() => toggleUsed(c)}
						/>
					{/each}
					{#if canCreateComponent}
						<MenuItem
							index={componentMatches.length}
							icon={icons.plus}
							label={`Create “${componentQ}”`}
							closeOnClick={false}
							onSelect={() => {
								components = [...components, componentQ];
								toggleUsed(componentQ);
								componentQuery = '';
							}}
						/>
					{/if}
					{#if componentMatches.length === 0 && !canCreateComponent}
						<DropdownEmpty>No components found</DropdownEmpty>
					{/if}
				</DropdownContent>
			</DropdownMenu>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — Dropdown">
		<PropsTable props={dropdownProps} />
	</DocSection>

	<DocSection title="API Reference — MenuItem">
		<PropsTable props={menuItemProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownMenu">
		<PropsTable props={dropdownMenuProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownTrigger">
		<PropsTable props={dropdownTriggerProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownContent">
		<PropsTable props={dropdownContentProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownSub">
		<PropsTable props={subProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownSubTrigger">
		<PropsTable props={subTriggerProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownSubContent">
		<PropsTable props={subContentProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownSearch">
		<PropsTable props={searchProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownEmpty">
		<PropsTable props={emptyProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownLabel">
		<PropsTable props={labelProps} />
	</DocSection>

	<DocSection title="API Reference — DropdownSeparator">
		<PropsTable props={separatorProps} />
	</DocSection>
</DocPage>
