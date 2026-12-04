<!-- Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-app/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Paste-and-run app shell. peek="hover" floats the collapsed rail back out
	// the moment the cursor reaches its edge or the trigger; pinning it open
	// from that peek is seamless. State persists to the "sidebar_state" cookie —
	// read it in a server load for a flicker-free default:
	//
	//   // +layout.server.ts
	//   export const load = ({ cookies }) => ({
	//     sidebarOpen: cookies.get('sidebar_state') !== 'false',
	//   });
	//   <SidebarProvider defaultOpen={data.sidebarOpen}>…
	// ---------------------------------------------------------------------------
	import { SidebarProvider, SidebarInset } from '#lib/components/ui/sidebar/index.js';
	import { AppSidebar } from '#lib/components/sidebar-app/index.js';
	import { SidebarInsetTopbar } from '#lib/components/sidebar-inset-topbar/index.js';
</script>

<SidebarProvider peek="hover">
	<AppSidebar />
	<SidebarInset>
		<SidebarInsetTopbar />
		<main class="flex flex-1 flex-col gap-4 p-4">
			<!-- your page -->
		</main>
	</SidebarInset>
</SidebarProvider>
