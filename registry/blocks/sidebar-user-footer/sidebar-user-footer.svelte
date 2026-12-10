<!-- Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-user-footer.tsx @ d26eb157 (SidebarUserFooter) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Footer user row: identity anchors the sidebar's outer edge. The 20px
	// avatar pulls -ml-0.5 to centre on the rows' leading icon axis; the
	// chevron rides a 24px slot pulled -mr-0.5 onto the trailing action axis —
	// the same axes every other sidebar row uses. Its menu opens upward on the
	// shared sidebar menu grid, so labels and trailing glyphs line up with the
	// trigger row exactly.
	// ---------------------------------------------------------------------------
	import {
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
	} from '#lib/components/ui/sidebar/index.js';
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { SIDEBAR_MENU_POPUP } from '#lib/sidebar-menu-grid.js';
	import type { SidebarUserFooterProps } from './sidebar-user-footer.js';

	let { name, avatar, menu, class: className }: SidebarUserFooterProps = $props();

	const sizeClasses = useSize();
	const icons = useIcons();
	const ChevronsUpDown = $derived(icons['chevrons-up-down']);
</script>

<SidebarMenu aria-label="User" class={cn(className)}>
	<SidebarMenuItem>
		<DropdownMenu>
			<DropdownTrigger>
				{#snippet render(props)}
					<SidebarMenuButton {...props} aria-label="Open user menu">
						<span class="-ml-0.5 -mr-0.5 flex size-5 shrink-0 items-center justify-center">
							{@render avatar()}
						</span>
						<span
							class="min-w-0 truncate text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] text-foreground"
						>
							{#if typeof name === 'string'}{name}{:else}{@render name()}{/if}
						</span>
						<span class="ml-auto -mr-0.5 flex size-6 shrink-0 items-center justify-center">
							<ChevronsUpDown
								size={sizeClasses.icon}
								strokeWidth={1.5}
								class="text-muted-foreground"
							/>
						</span>
					</SidebarMenuButton>
				{/snippet}
			</DropdownTrigger>
			<DropdownContent class={SIDEBAR_MENU_POPUP} side="top" align="start" sideOffset={6}>
				{@render menu()}
			</DropdownContent>
		</DropdownMenu>
	</SidebarMenuItem>
</SidebarMenu>
