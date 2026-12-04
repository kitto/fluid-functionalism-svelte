<!-- Fixture for tests/sidebar-label.test.ts: row and group labels as text, as label, and mixed. -->
<script lang="ts">
	import {
		SidebarGroup,
		SidebarGroupLabel,
		SidebarGroupContent,
	} from '#lib/components/ui/sidebar-core/index.js';
	import {
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
	} from '#lib/components/ui/sidebar-menu/index.js';

	let { text = 'Summarise the Q3 board deck' }: { text?: string } = $props();
</script>

<SidebarGroup collapsible>
	<SidebarGroupLabel>Threads</SidebarGroupLabel>
	<SidebarGroupContent>
		<SidebarMenu aria-label="Rows">
			<SidebarMenuItem>
				<SidebarMenuButton isActive>{text}</SidebarMenuButton>
			</SidebarMenuItem>
			<SidebarMenuItem>
				<SidebarMenuButton label="Agents"><span data-testid="chevron">›</span></SidebarMenuButton>
			</SidebarMenuItem>
			<SidebarMenuItem>
				<SidebarMenuButton
					><span data-testid="avatar">AL</span><span>Ada Lovelace</span></SidebarMenuButton
				>
			</SidebarMenuItem>
		</SidebarMenu>
	</SidebarGroupContent>
</SidebarGroup>
