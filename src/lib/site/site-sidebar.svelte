<!-- Ported from mickadesign/fluid-functionalism app/components/sidebar.tsx @ d26eb157 (SiteSidebar) -->
<script lang="ts">
	// The site's own navigation rail — the Sidebar component, dogfooded.
	// Svelte: the mobile sheet's settings block lands with the right panel. Rows link only to
	// pages this site has (nav.ts).
	import { page } from '$app/state';
	import {
		Sidebar,
		SidebarContent,
		SidebarGroup,
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
	} from '#lib/components/ui/sidebar/index.js';
	import { navComponents, navSystems } from '#lib/docs/nav.js';
	import { systemSoonList } from '#lib/docs/components.js';
	import NavGroup from './nav-group.svelte';
	import SiteCommandMenuTrigger from './site-command-menu-trigger.svelte';
	import NewDot from './new-dot.svelte';

	const pathname = $derived(page.url.pathname.replace(/(.)\/$/, '$1'));
</script>

<Sidebar collapsible="offcanvas" bordered={false} rail={false} class="ml-2">
	<SidebarContent class="py-2">
		<!-- Search: opens the site's command menu (⌘K anywhere). -->
		<SidebarGroup>
			<SiteCommandMenuTrigger />
		</SidebarGroup>

		<!-- Top-level navigation -->
		<SidebarGroup>
			<SidebarMenu aria-label="Main navigation">
				<SidebarMenuItem>
					<SidebarMenuButton render="a" href="/" isActive={pathname === '/'}>
						Showcase
					</SidebarMenuButton>
				</SidebarMenuItem>
				<SidebarMenuItem>
					<SidebarMenuButton render="a" href="/docs" isActive={pathname === '/docs'}>
						Introduction
					</SidebarMenuButton>
				</SidebarMenuItem>
				<SidebarMenuItem>
					<SidebarMenuButton
						render="a"
						href="/changelog"
						isActive={pathname === '/changelog'}
						label="Changelog"
					>
						<!-- The page itself is new: dotted by hand, unlike the docs
						     rows, which follow the changelog. -->
						<NewDot />
					</SidebarMenuButton>
				</SidebarMenuItem>
			</SidebarMenu>
		</SidebarGroup>

		<NavGroup
			label="System"
			entries={[...navSystems, ...systemSoonList.map((e) => ({ ...e, soon: true }))].sort((a, b) =>
				a.name.localeCompare(b.name),
			)}
			{pathname}
			ariaLabel="System navigation"
		/>
		<NavGroup
			label="Components"
			entries={navComponents}
			{pathname}
			ariaLabel="Component navigation"
		/>
	</SidebarContent>
</Sidebar>
