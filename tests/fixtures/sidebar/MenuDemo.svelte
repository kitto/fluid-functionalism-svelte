<!-- Fixture for tests/sidebar-hover.test.ts: a menu of rows placed at data-top. -->
<script lang="ts">
	import {
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
	} from '#lib/components/ui/sidebar-menu/index.js';

	let {
		rows,
	}: {
		rows: { label: string; top: number; active?: boolean }[];
	} = $props();
</script>

<SidebarMenu aria-label="Components">
	{#each rows as row (row.label)}
		<SidebarMenuItem>
			<SidebarMenuButton data-top={String(row.top)} isActive={row.active ?? false}>
				{row.label}
			</SidebarMenuButton>
		</SidebarMenuItem>
	{/each}
</SidebarMenu>
