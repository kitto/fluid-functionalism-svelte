<!-- Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-app/app-sidebar.tsx @ 033f95e7 (AppSidebar) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// A complete app sidebar assembled from the workspace-header, search-field,
	// and user-footer blocks: brand row with the peek cross-fade, search on the
	// rows' rhythm, collapsible sections with label actions, badge-carrying
	// rows, and the identity row anchoring the outer edge. Swap the seed data
	// in nav-data.ts and the names below for your own.
	// ---------------------------------------------------------------------------
	// Svelte: each section's rows sit in SidebarGroupContent, which is what a collapsible group
	// folds (DIVERGENCES.md, sidebar).
	import {
		Sidebar,
		SidebarHeader,
		SidebarContent,
		SidebarFooter,
		SidebarGroup,
		SidebarGroupLabel,
		SidebarGroupActions,
		SidebarGroupAction,
		SidebarGroupContent,
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarMenuBadge,
		type SidebarProps,
	} from '#lib/components/ui/sidebar/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { KeyCaps } from '#lib/key-cap/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import {
		SidebarWorkspaceHeader,
		WorkspaceTile,
	} from '#lib/components/sidebar-workspace-header/index.js';
	import { SidebarUserFooter } from '#lib/components/sidebar-user-footer/index.js';
	import { SidebarSearchField } from '#lib/components/sidebar-search-field/index.js';
	import { NAV_SECTIONS } from './nav-data.js';

	let props: Omit<SidebarProps, 'children'> = $props();

	let active = $state('Home');
	const icons = useIcons();
	const PlusIcon = $derived(icons.plus);
</script>

<Sidebar variant="inset" {...props}>
	<SidebarHeader>
		<SidebarWorkspaceHeader name="Acme Inc" checkedIndex={0}>
			{#snippet tile()}<WorkspaceTile>A</WorkspaceTile>{/snippet}
			{#snippet menu()}
				<MenuItem index={0} label="Acme Inc" checked onSelect={() => {}} />
				<MenuItem index={1} label="Personal" onSelect={() => {}} />
				<MenuItem index={2} icon={PlusIcon} label="New workspace" onSelect={() => {}} />
			{/snippet}
		</SidebarWorkspaceHeader>
		<!-- Search + action rows are ONE block: the field reads as the list's
		     first row, on the menu rows' own tight rhythm. -->
		<div class="flex flex-col gap-0.5">
			<SidebarSearchField />
			<SidebarMenu>
				<SidebarMenuItem>
					<SidebarMenuButton icon={PlusIcon} label="New">
						<!-- shortcut chip, revealed on row hover -->
						<span
							class="ml-auto inline-flex opacity-0 transition-opacity duration-80 group-hover/menu-item:opacity-100 group-focus-within/menu-item:opacity-100"
						>
							<KeyCaps keys="⇧⌘O" />
						</span>
					</SidebarMenuButton>
				</SidebarMenuItem>
			</SidebarMenu>
		</div>
	</SidebarHeader>

	<SidebarContent>
		{#each NAV_SECTIONS as section (section.label)}
			<SidebarGroup collapsible>
				<SidebarGroupLabel>{section.label}</SidebarGroupLabel>
				<SidebarGroupActions>
					<Tooltip content="Add item" side="top">
						{#snippet children(tooltipProps)}
							<SidebarGroupAction {...tooltipProps} aria-label="Add item">
								<PlusIcon />
							</SidebarGroupAction>
						{/snippet}
					</Tooltip>
				</SidebarGroupActions>
				<SidebarGroupContent>
					<SidebarMenu>
						{#each section.items as item (item.label)}
							<SidebarMenuItem>
								<SidebarMenuButton
									icon={icons[item.icon]}
									isActive={item.label === active}
									onclick={() => (active = item.label)}
								>
									{item.label}
								</SidebarMenuButton>
								{#if item.badge}<SidebarMenuBadge>{item.badge}</SidebarMenuBadge>{/if}
							</SidebarMenuItem>
						{/each}
					</SidebarMenu>
				</SidebarGroupContent>
			</SidebarGroup>
		{/each}
	</SidebarContent>

	<SidebarFooter>
		<SidebarUserFooter name="Jane Doe">
			{#snippet avatar()}
				<span
					class="flex size-5 items-center justify-center rounded-full bg-muted-foreground text-[length:var(--fs-micro-compact,10px)] leading-[var(--lh-micro-compact,12px)] text-background"
				>
					J
				</span>
			{/snippet}
			{#snippet menu()}
				<MenuItem index={0} icon={icons.user} label="Profile" onSelect={() => {}} />
				<MenuItem index={1} icon={icons.settings} label="Settings" onSelect={() => {}} />
				<MenuItem index={2} icon={icons['arrow-left']} label="Log out" onSelect={() => {}} />
			{/snippet}
		</SidebarUserFooter>
	</SidebarFooter>
</Sidebar>
