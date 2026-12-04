<!-- Fixture for tests/sidebar-sheet-close.test.ts: upstream's setup(). -->
<script lang="ts">
	import {
		SidebarProvider,
		Sidebar,
		SidebarContent,
		SidebarTrigger,
	} from '#lib/components/ui/sidebar/index.js';
</script>

<SidebarProvider>
	<Sidebar>
		<SidebarContent>Nav</SidebarContent>
	</Sidebar>
	<SidebarTrigger />
</SidebarProvider>
