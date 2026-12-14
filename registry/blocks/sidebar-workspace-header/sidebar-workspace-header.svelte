<!-- Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-workspace-header.tsx @ d26eb157 (SidebarWorkspaceHeader) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Workspace brand row for a sidebar header.
	//
	// While the sidebar is only PEEKING (a collapsed rail floated out by
	// `peek="hover"` / `peek="click"`), the overlay itself covers the pointer's
	// one way to pin the sidebar open — so a SidebarTrigger takes the tile's
	// slot: a sibling positioned over the row (the menu-action pattern), never a
	// button nested inside the row button. The trigger and the tile CROSS-FADE in
	// place — neither element ever moves, only opacity — and the row's constant
	// pl-8 keeps the name pinned on the rows' 32px text axis while they swap.
	// Without peek enabled the trigger simply never shows.
	// ---------------------------------------------------------------------------
	import {
		SidebarMenu,
		SidebarMenuItem,
		SidebarMenuButton,
		SidebarTrigger,
		useSidebar,
	} from '#lib/components/ui/sidebar/index.js';
	import {
		DropdownMenu,
		DropdownTrigger,
		DropdownContent,
	} from '#lib/components/ui/dropdown/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { SIDEBAR_MENU_POPUP } from '#lib/sidebar-menu-grid.js';
	import type { SidebarWorkspaceHeaderProps } from './sidebar-workspace-header.js';

	let { name, tile, menu, checkedIndex }: SidebarWorkspaceHeaderProps = $props();

	const sizeClasses = useSize();
	const icons = useIcons();
	const ChevronDown = $derived(icons['chevron-down']);
	const sidebar = useSidebar();

	// No hover/press fill on this trigger (the Button's first child is its bg
	// layer): its box is off-axis from the tile slot it overlays, so a
	// background reads as a second, non-concentric rectangle behind the glyph.
	// [&_svg]:size-4 matches the topbar trigger's 16px glyph — icon-compact
	// would otherwise draw this one at 14px.
	const triggerFade = $derived(
		`[&>span:first-child]:hidden [&_svg]:size-4 transition-opacity duration-80 ${
			sidebar.isPeeking ? 'opacity-100' : 'pointer-events-none opacity-0'
		}`,
	);
</script>

<!-- The tile sits absolutely in the row's leading slot — 20px at left-1.5
     centres it on the rows' 16px leading icon axis. -->
{#snippet tileSlot()}
	<span
		aria-hidden="true"
		class="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 transition-opacity duration-80 {sidebar.isPeeking
			? 'opacity-0'
			: 'opacity-100'}"
	>
		{@render tile()}
	</span>
{/snippet}

{#snippet nameSpan()}
	<span
		class="min-w-0 truncate text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] text-foreground"
		style:font-variation-settings={fontWeights.semibold}
	>
		{#if typeof name === 'string'}{name}{:else}{@render name()}{/if}
	</span>
{/snippet}

{#if !menu}
	<!-- Not interactive, so it renders outside SidebarMenu — a menu row would
	     track the traveling hover background. -->
	<div class="relative flex h-8 items-center pl-8 pr-2">
		<SidebarTrigger
			size="icon-compact"
			aria-hidden={!sidebar.isPeeking || undefined}
			tabindex={sidebar.isPeeking ? undefined : -1}
			class="absolute left-1 top-1/2 -translate-y-1/2 {triggerFade}"
		/>
		{@render tileSlot()}
		{@render nameSpan()}
	</div>
{:else}
	<!-- @container: the row hides its dropdown chevron once it gets too narrow
	     to show a useful slice of the name (squeezed by trailing header actions
	     or a mid-drag width) — the text keeps whatever room is left. -->
	<SidebarMenu aria-label="Workspace" class="@container">
		<SidebarMenuItem>
			<SidebarTrigger
				size="icon-compact"
				aria-hidden={!sidebar.isPeeking || undefined}
				tabindex={sidebar.isPeeking ? undefined : -1}
				class="absolute left-1 top-1/2 z-20 -translate-y-1/2 {triggerFade}"
			/>
			<DropdownMenu>
				<DropdownTrigger>
					{#snippet render(props)}
						<SidebarMenuButton {...props} aria-label="Switch workspace" class="pl-8">
							{@render tileSlot()}
							{@render nameSpan()}
							<span class="ml-auto inline-flex @max-[7rem]:hidden">
								<ChevronDown
									size={sizeClasses.icon}
									strokeWidth={1.5}
									class="text-muted-foreground"
								/>
							</span>
						</SidebarMenuButton>
					{/snippet}
				</DropdownTrigger>
				<!-- Trigger-width popup on the shared sidebar menu grid: items start
				     at the row's edge, icon slots land on the leading axis, and the
				     check sits on the chevron's vertical axis. -->
				<DropdownContent class={SIDEBAR_MENU_POPUP} align="start" sideOffset={4} {checkedIndex}>
					{@render menu()}
				</DropdownContent>
			</DropdownMenu>
		</SidebarMenuItem>
	</SidebarMenu>
{/if}
