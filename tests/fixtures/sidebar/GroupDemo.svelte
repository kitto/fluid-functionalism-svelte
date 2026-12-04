<!-- Fixture for tests/sidebar-group*.test.ts: a collapsible group with a header action. -->
<script lang="ts">
	import {
		SidebarGroup,
		SidebarGroupLabel,
		SidebarGroupAction,
		SidebarGroupContent,
	} from '#lib/components/ui/sidebar-core/index.js';
	import {
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
	} from '#lib/components/ui/sidebar-menu/index.js';

	let {
		collapsible = true,
		defaultOpen = true,
		open = $bindable(),
		action = false,
		onOpenChange,
	}: {
		collapsible?: boolean;
		defaultOpen?: boolean;
		open?: boolean;
		action?: boolean;
		onOpenChange?: (open: boolean) => void;
	} = $props();
</script>

<SidebarGroup {collapsible} {defaultOpen} bind:open {onOpenChange}>
	<SidebarGroupLabel>Components</SidebarGroupLabel>
	{#if action}<SidebarGroupAction aria-label="Add">+</SidebarGroupAction>{/if}
	<SidebarGroupContent>
		<SidebarMenu aria-label="Components">
			<SidebarMenuItem><SidebarMenuButton>Accordion</SidebarMenuButton></SidebarMenuItem>
		</SidebarMenu>
	</SidebarGroupContent>
</SidebarGroup>
