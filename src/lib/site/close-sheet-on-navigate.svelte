<!-- Ported from mickadesign/fluid-functionalism app/components/sidebar-layout.tsx @ 6c7bfa59 (CloseSheetOnNavigate) -->
<script lang="ts">
	// Closes the mobile sheet whenever the route changes.
	import { afterNavigate } from '$app/navigation';
	import { useSidebar } from '#lib/components/ui/sidebar/index.js';

	const sidebar = useSidebar();
	afterNavigate(() => sidebar.setOpenMobile(false));
</script>
