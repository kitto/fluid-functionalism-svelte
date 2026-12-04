<!-- Ported from mickadesign/fluid-functionalism app/docs/command-menu/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. The Playground section waits for the playgrounds
	// (not in version 1), so the dialog section's ⌘K opens the site's own menu.
	import { showSuccessToast } from '#lib/docs/settings-toast.js';
	import {
		CommandMenu,
		CommandMenuDialog,
		CommandMenuInput,
		CommandMenuTabs,
		CommandMenuFilters,
		CommandMenuList,
		CommandMenuEmpty,
		CommandMenuItem,
		CommandMenuShortcut,
		CommandMenuFooter,
		useIsMac,
		type CommandMenuItemData,
	} from '#lib/components/ui/command-menu/index.js';
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
	} from '#lib/components/ui/select/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { useIcon } from '#lib/icon-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import {
		COMMAND_MENU_SUGGESTIONS,
		COMMAND_MENU_TABS,
		COMMAND_MENU_TYPES,
		COMMAND_MENU_SORTS,
		COMMAND_MENU_COPY,
		useCommandMenuItems,
	} from '#lib/docs/command-menu-items.js';
	import {
		itemDataProps,
		rootProps,
		dialogProps,
		inputProps,
		listProps,
		itemProps,
		tabsProps,
		footerProps,
		shortcutProps,
		platformProps,
	} from '#lib/docs/api/command-menu.js';
	import {
		basicCode,
		detailsCode,
		suggestionsCode,
		tabsCode,
		filtersCode,
		dialogCode,
		footerCode,
		customRowsCode,
	} from './code.js';
	import Panel from './panel.svelte';

	const TABS = COMMAND_MENU_TABS;

	const plusIcon = useIcon('plus');
	const mac = $derived.by(useIsMac());
	const plain = $derived.by(useCommandMenuItems({ descriptions: false, shortcuts: false }));
	const full = $derived.by(useCommandMenuItems());
	const run = (item: CommandMenuItemData) => showSuccessToast(`Ran “${item.label}”`);

	let tab = $state('all');
	let footerTab = $state('all');
	const tabbed = $derived(tab === 'all' ? full : full.filter((item) => item.group === tab));

	let type = $state('all');
	let sort = $state('default');
	const filtered = $derived.by(() => {
		const rows = type === 'all' ? full : full.filter((item) => item.group === type);
		return sort === 'az' ? [...rows].sort((a, b) => a.label.localeCompare(b.label)) : rows;
	});

	let open = $state(false);
	let openNoKey = $state(false);
</script>

<svelte:head>
	<title>CommandMenu · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="CommandMenu"
	slug="command-menu"
	description="1 field over every action. Type, arrow, Enter."
>
	<DocSection title="Basic">
		<p class="text-site-body text-muted-foreground">
			Type to filter, press ↓ ↑ to move, Enter to run. Rows come from <code>items</code>, grouped by
			<code>group</code>.
		</p>
		<ComponentPreview code={basicCode} minHeightClass="min-h-[400px]">
			<Panel>
				<CommandMenu items={plain} onSelect={run}>
					<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
					<CommandMenuList>
						<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
					</CommandMenuList>
				</CommandMenu>
			</Panel>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Descriptions, shortcuts, disabled rows">
		<p class="text-site-body text-muted-foreground">
			3 more fields per row: <code>description</code>, <code>shortcut</code> caps, and
			<code>disabled</code>, which the arrows skip. Type <code>clipboard</code>: keywords match too.
		</p>
		<ComponentPreview code={detailsCode} minHeightClass="min-h-[400px]">
			<Panel>
				<CommandMenu items={full} onSelect={run}>
					<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
					<CommandMenuList>
						<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
					</CommandMenuList>
				</CommandMenu>
			</Panel>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Suggestions">
		<p class="text-site-body text-muted-foreground">
			3 suggested rows lead until you type 1 letter, then the groups take over.
		</p>
		<ComponentPreview code={suggestionsCode} minHeightClass="min-h-[400px]">
			<Panel>
				<CommandMenu
					items={full}
					suggestions={COMMAND_MENU_SUGGESTIONS}
					suggestionsLabel="Recent"
					onSelect={run}
				>
					<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
					<CommandMenuList>
						<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
					</CommandMenuList>
				</CommandMenu>
			</Panel>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Tabs">
		<p class="text-site-body text-muted-foreground">
			Click a tab or press ← →, then derive <code>items</code> from the value. Children hug the
			row's end: put <code>CommandMenuFilters</code> there to share the line.
		</p>
		<ComponentPreview code={tabsCode} minHeightClass="min-h-[400px]">
			<Panel>
				<CommandMenu items={tabbed} onSelect={run}>
					<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
					<CommandMenuTabs tabs={TABS} value={tab} onValueChange={(v) => (tab = v)} />
					<CommandMenuList>
						<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
					</CommandMenuList>
				</CommandMenu>
			</Panel>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Filters">
		<p class="text-site-body text-muted-foreground">
			A frameless compact row under the field: drop borderless Selects or ghost Buttons in.
		</p>
		<ComponentPreview code={filtersCode} minHeightClass="min-h-[400px]">
			<Panel>
				<CommandMenu items={filtered} onSelect={run}>
					<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
					<CommandMenuFilters>
						<Select value={type} onValueChange={(v: string) => (type = v)}>
							<SelectTrigger variant="borderless" aria-label="Type" />
							<SelectContent>
								{#each COMMAND_MENU_TYPES as option, i (option.value)}
									<SelectItem value={option.value} index={i}>{option.label}</SelectItem>
								{/each}
							</SelectContent>
						</Select>
						<Select value={sort} onValueChange={(v: string) => (sort = v)}>
							<SelectTrigger variant="borderless" aria-label="Sort" />
							<SelectContent>
								{#each COMMAND_MENU_SORTS as option, i (option.value)}
									<SelectItem value={option.value} index={i}>{option.label}</SelectItem>
								{/each}
							</SelectContent>
						</Select>
					</CommandMenuFilters>
					<CommandMenuList>
						<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
					</CommandMenuList>
				</CommandMenu>
			</Panel>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Dialog and trigger shortcut">
		<p class="text-site-body text-muted-foreground">
			Press {mac ? '⌘P' : 'Ctrl+P'} anywhere on this page: this demo binds its own combo, and the default
			{mac ? '⌘K' : 'Ctrl+K'} opens the site's menu. A pick or Escape closes it.
		</p>
		<ComponentPreview code={dialogCode}>
			<div class="flex flex-wrap items-center gap-3">
				<Button variant="secondary" onclick={() => (open = true)} class="pr-3">
					Open
					<CommandMenuShortcut keys="mod+p" class="ml-1" />
				</Button>
				<CommandMenuDialog {open} onOpenChange={(next) => (open = next)} shortcut="mod+p">
					<CommandMenu items={full} suggestions={COMMAND_MENU_SUGGESTIONS} onSelect={run}>
						<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
						<CommandMenuList>
							<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
						</CommandMenuList>
					</CommandMenu>
				</CommandMenuDialog>
				<Button variant="ghost" onclick={() => (openNoKey = true)}>Open, no shortcut</Button>
				<CommandMenuDialog
					open={openNoKey}
					onOpenChange={(next) => (openNoKey = next)}
					shortcut={null}
				>
					<CommandMenu items={full} onSelect={run}>
						<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
						<CommandMenuList>
							<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
						</CommandMenuList>
					</CommandMenu>
				</CommandMenuDialog>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Footer hints">
		<p class="text-site-body text-muted-foreground">
			4 hints at most, following the menu: ← → with tabs, Esc in a dialog, and ↵ named after the
			highlighted row (its <code>action</code>, or its label). Pass <code>hints</code> for your own.
		</p>
		<ComponentPreview code={footerCode} minHeightClass="min-h-[400px]">
			<Panel>
				<CommandMenu items={full} suggestions={COMMAND_MENU_SUGGESTIONS} onSelect={run}>
					<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
					<CommandMenuTabs tabs={TABS} value={footerTab} onValueChange={(v) => (footerTab = v)} />
					<CommandMenuList>
						<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
					</CommandMenuList>
					<CommandMenuFooter />
				</CommandMenu>
			</Panel>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Custom rows">
		<p class="text-site-body text-muted-foreground">
			1 <code>CommandMenuItem</code> per row from <code>renderItem</code>: children replace the
			label, the icon and caps stay.
		</p>
		<ComponentPreview code={customRowsCode} minHeightClass="min-h-[400px]">
			<Panel>
				<CommandMenu items={full} onSelect={run}>
					<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
					<CommandMenuList>
						{#snippet renderItem(item: CommandMenuItemData)}
							<CommandMenuItem value={item.value} icon={item.icon ?? plusIcon()}>
								<span class="flex min-w-0 flex-1 items-baseline gap-2">
									<span class="truncate [text-box:trim-both_cap_alphabetic] py-1 -my-1"
										>{item.label}</span
									>
									<span
										class="truncate text-muted-foreground [text-box:trim-both_cap_alphabetic] py-1 -my-1"
										>{item.group}</span
									>
								</span>
							</CommandMenuItem>
						{/snippet}
						<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
					</CommandMenuList>
				</CommandMenu>
			</Panel>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference: Item data">
		<PropsTable props={itemDataProps} />
	</DocSection>

	<DocSection title="API Reference: CommandMenu">
		<PropsTable props={rootProps} />
	</DocSection>

	<DocSection title="API Reference: CommandMenuDialog">
		<PropsTable props={dialogProps} />
	</DocSection>

	<DocSection title="API Reference: CommandMenuInput">
		<PropsTable props={inputProps} />
	</DocSection>

	<DocSection title="API Reference: CommandMenuTabs">
		<PropsTable props={tabsProps} />
	</DocSection>

	<DocSection title="API Reference: CommandMenuList">
		<PropsTable props={listProps} />
	</DocSection>

	<DocSection title="API Reference: CommandMenuItem">
		<PropsTable props={itemProps} />
	</DocSection>

	<DocSection title="API Reference: CommandMenuFooter">
		<PropsTable props={footerProps} />
	</DocSection>

	<DocSection title="API Reference: CommandMenuShortcut">
		<PropsTable props={shortcutProps} />
	</DocSection>

	<DocSection title="API Reference: CommandMenuPlatform">
		<PropsTable props={platformProps} />
	</DocSection>
</DocPage>
