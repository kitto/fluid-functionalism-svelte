<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (SidebarTile) -->
<script lang="ts" module>
	// ── An app window, packed ────────────────────────────────────

	// Icons whose Sharp and Pill drawings differ most, so the tile shows the switch.
	const NAV: [string, string][] = [
		// The skill's icon; a set without it draws the pencil.
		['pen-tool', 'New icon'],
		['search', 'Search'],
		['mail', 'Requests'],
		['calendar', 'Releases'],
	];

	// An app's pages, not a list of threads.
	const WORKSPACE: [string, string, string?][] = [
		['home', 'Overview'],
		['shapes', 'Icons'],
		['users', 'Members', '3'],
		['scaling', 'Sizes'],
	];

	const LIBRARY: [string, string][] = [
		['image', 'Assets'],
		['copy', 'Templates'],
		['lock', 'Licenses'],
		['credit-card', 'Billing'],
	];
</script>

<script lang="ts">
	import {
		SidebarProvider,
		Sidebar,
		SidebarContent,
		SidebarGroup,
		SidebarGroupLabel,
		SidebarGroupAction,
		SidebarGroupActions,
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarMenuBadge,
		SidebarHeader,
		SidebarInset,
	} from '#lib/components/ui/sidebar/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import Backdrop from './backdrop.svelte';
	import { NEUTRAL_ART, useAllIcons, useTileRadius } from './sections.svelte.js';

	const icons = useAllIcons();
	const PanelLeft = $derived(icons['panel-left']);
	const ArrowLeft = $derived(icons['arrow-left']);
	const ArrowRight = $derived(icons['arrow-right']);
	const Star = $derived(icons.star);
	const Folder = $derived(icons.folder);
	const radius = useTileRadius();
</script>

<Backdrop art={NEUTRAL_ART}>
	<!-- On a phone or any touch screen the sidebar's list doesn't scroll: a
	     swipe over the tile scrolls the page, not the cropped window. -->
	<div
		class="absolute left-[8%] top-[6%] -bottom-10 -right-24 overflow-hidden border border-black/10 bg-background shadow-2xl max-md:[&_[data-sidebar=content]]:!overflow-hidden pointer-coarse:[&_[data-sidebar=content]]:!overflow-hidden"
		style:border-radius={radius.window}
	>
		<SidebarProvider class="h-full min-h-0" persist={false} shortcut={null} width="17rem">
			<Sidebar collapsible="none" variant="inset" class="h-full">
				<SidebarHeader>
					<div class="flex h-8 items-center gap-2 px-2">
						{#each ['#ff5f57', '#febc2e', '#28c840'] as c (c)}
							<span class="size-3 rounded-full opacity-40" style:background={c}></span>
						{/each}
						<!-- The window's controls as ghost buttons, so they answer the
						     pointer. Their 28px boxes are pulled in by the 6px each
						     adds around its 16px icon, so the icons stay where they were. -->
						<Button
							size="icon-compact"
							variant="ghost"
							aria-label="Toggle sidebar"
							class="ml-1.5 [&_svg]:!size-4"
						>
							<PanelLeft size={16} strokeWidth={1.5} />
						</Button>
						<Button
							size="icon-compact"
							variant="ghost"
							aria-label="Back"
							class="-mr-2 ml-auto [&_svg]:!size-4"
						>
							<ArrowLeft size={16} strokeWidth={1.5} />
						</Button>
						<Button
							size="icon-compact"
							variant="ghost"
							aria-label="Forward"
							disabled
							class="-mr-1.5 [&_svg]:!size-4"
						>
							<ArrowRight size={16} strokeWidth={1.5} />
						</Button>
					</div>
					<SidebarMenu aria-label="Navigate">
						{#each NAV as [slot, label] (label)}
							<SidebarMenuItem>
								<SidebarMenuButton icon={icons[slot] ?? icons.pencil} {label} />
							</SidebarMenuItem>
						{/each}
					</SidebarMenu>
				</SidebarHeader>
				<SidebarContent>
					<SidebarGroup>
						<SidebarGroupLabel label="Workspace" />
						<SidebarGroupActions>
							<SidebarGroupAction aria-label="Favorites">
								<Star />
							</SidebarGroupAction>
							<SidebarGroupAction aria-label="New folder">
								<Folder />
							</SidebarGroupAction>
						</SidebarGroupActions>
						<SidebarMenu>
							{#each WORKSPACE as [slot, label, badge], i (label)}
								<SidebarMenuItem>
									<SidebarMenuButton icon={icons[slot]} isActive={i === 1} {label} />
									{#if badge}<SidebarMenuBadge>{badge}</SidebarMenuBadge>{/if}
								</SidebarMenuItem>
							{/each}
						</SidebarMenu>
					</SidebarGroup>
					<SidebarGroup>
						<SidebarGroupLabel label="Library" />
						<SidebarMenu>
							{#each LIBRARY as [slot, label] (label)}
								<SidebarMenuItem>
									<SidebarMenuButton icon={icons[slot]} {label} />
								</SidebarMenuItem>
							{/each}
						</SidebarMenu>
					</SidebarGroup>
				</SidebarContent>
			</Sidebar>
			<SidebarInset class="min-h-0" />
		</SidebarProvider>
	</div>
</Backdrop>
