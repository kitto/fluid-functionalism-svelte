<!-- Fixture for tests/sidebar-blocks.test.ts: the sidebar-app block's page shell, and a lockup. -->
<script lang="ts">
	import { SidebarProvider, SidebarInset } from '#lib/components/ui/sidebar/index.js';
	import { AppSidebar } from '#lib/components/sidebar-app/index.js';
	import { SidebarInsetTopbar } from '#lib/components/sidebar-inset-topbar/index.js';
	import {
		SidebarWorkspaceHeader,
		WorkspaceTile,
	} from '#lib/components/sidebar-workspace-header/index.js';

	let { lockup = false }: { lockup?: boolean } = $props();
</script>

<SidebarProvider peek="hover" persist={false}>
	{#if lockup}
		<SidebarWorkspaceHeader name="Lockup">
			{#snippet tile()}<WorkspaceTile>L</WorkspaceTile>{/snippet}
		</SidebarWorkspaceHeader>
	{:else}
		<AppSidebar />
	{/if}
	<SidebarInset>
		<SidebarInsetTopbar><span>Page</span></SidebarInsetTopbar>
	</SidebarInset>
</SidebarProvider>
