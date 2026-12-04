<!-- Fixture for tests/sidebar-trailing.test.ts: rows with a badge, one action and a cluster. -->
<script lang="ts">
	import {
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarMenuAction,
		SidebarMenuActions,
		SidebarMenuBadge,
	} from '#lib/components/ui/sidebar-menu/index.js';

	let { cluster = true }: { cluster?: boolean } = $props();
</script>

<SidebarMenu aria-label="Rows">
	<SidebarMenuItem>
		<SidebarMenuButton>Plain</SidebarMenuButton>
	</SidebarMenuItem>
	<SidebarMenuItem>
		<SidebarMenuButton>Badged</SidebarMenuButton>
		<SidebarMenuBadge>3</SidebarMenuBadge>
	</SidebarMenuItem>
	<SidebarMenuItem>
		<SidebarMenuButton>One action</SidebarMenuButton>
		<SidebarMenuAction aria-label="More">…</SidebarMenuAction>
	</SidebarMenuItem>
	{#if cluster}
		<SidebarMenuItem>
			<SidebarMenuButton>Cluster</SidebarMenuButton>
			<SidebarMenuActions showOnHover>
				<SidebarMenuAction aria-label="Edit">e</SidebarMenuAction>
				<SidebarMenuAction aria-label="Delete">d</SidebarMenuAction>
			</SidebarMenuActions>
			<SidebarMenuBadge>9</SidebarMenuBadge>
		</SidebarMenuItem>
	{/if}
</SidebarMenu>
