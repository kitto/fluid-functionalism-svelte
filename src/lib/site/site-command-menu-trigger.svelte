<!-- Ported from mickadesign/fluid-functionalism app/components/site-command-menu.tsx @ d26eb157 (SiteCommandMenuTrigger) -->
<script lang="ts">
	/** The "Search ⌘K" row at the top of the sidebar. */
	import { KeyCaps } from '#lib/key-cap/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useIsMac } from '#lib/components/ui/command-menu/index.js';
	import {
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarMenuBadge,
	} from '#lib/components/ui/sidebar/index.js';
	import { useSiteCommandMenu } from './site-command-menu.js';

	const icons = useIcons();
	const mac = $derived.by(useIsMac());
	const { setOpen } = useSiteCommandMenu();
</script>

<SidebarMenu aria-label="Search">
	<SidebarMenuItem>
		<SidebarMenuButton icon={icons.search} onclick={() => setOpen(true)}>Search</SidebarMenuButton>
		<!-- The site's key caps, one per key, 1px down to stay centered
		     where the 20px badge sat. -->
		<SidebarMenuBadge class="mt-px px-0 [@media(hover:none)]:hidden">
			<KeyCaps keys={mac ? ['⌘', 'K'] : ['Ctrl', 'K']} />
		</SidebarMenuBadge>
	</SidebarMenuItem>
</SidebarMenu>
