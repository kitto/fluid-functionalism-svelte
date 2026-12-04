<!-- Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-app/inset-topbar.tsx @ 6c7bfa59 (the trigger) -->
<script lang="ts">
	// Svelte: a component of its own, as the sidebar's context is read when a component starts.
	import { SidebarTrigger, useSidebar } from '#lib/components/ui/sidebar/index.js';

	const sidebar = useSidebar();
</script>

<SidebarTrigger
	class="transition-opacity delay-200 duration-160 {sidebar.isPeeking
		? 'opacity-0'
		: 'opacity-100'}"
/>
