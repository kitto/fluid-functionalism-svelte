<!-- Ported from mickadesign/fluid-functionalism app/components/sidebar.tsx @ 6c7bfa59 (SiteSidebar) -->
<script lang="ts">
	// The site's own navigation rail — the Sidebar component, dogfooded.
	// Svelte: the New dots (the changelog's release marks) and the mobile sheet's settings block
	// land with the changelog and the right panel. Rows link only to pages this site has (nav.ts).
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
	import NavGroup from './nav-group.svelte';
	import SiteCommandMenuTrigger from './site-command-menu-trigger.svelte';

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
					<SidebarMenuButton render="a" href="/changelog" isActive={pathname === '/changelog'}>
						Changelog
					</SidebarMenuButton>
				</SidebarMenuItem>
			</SidebarMenu>
		</SidebarGroup>

		<NavGroup label="System" entries={navSystems} {pathname} ariaLabel="System navigation" />
		<NavGroup
			label="Components"
			entries={navComponents}
			{pathname}
			ariaLabel="Component navigation"
		/>
	</SidebarContent>
</Sidebar>
