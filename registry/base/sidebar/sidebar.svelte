<!-- Ported from mickadesign/fluid-functionalism registry/base/sidebar.tsx @ 033f95e7 (Sidebar) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { SidebarShell, useSidebar } from '#lib/components/ui/sidebar-core/index.js';
	import SidebarSheet from './sidebar-sheet.svelte';
	import type { SidebarProps } from './sidebar.js';

	let {
		side = 'left',
		variant = 'sidebar',
		collapsible = 'offcanvas',
		bordered = true,
		rail = true,
		railTooltipOpen,
		class: className,
		style,
		children,
		ref = $bindable(null),
		...props
	}: SidebarProps = $props();

	const sidebar = useSidebar();

	// The provider mirrors the side into the default shortcut ("[" / "]")
	// and the rail handle.
	$effect(() => sidebar.registerSide(side));
</script>

{#if collapsible === 'none'}
	<div
		bind:this={ref}
		data-slot="sidebar"
		data-variant={variant}
		data-side={side}
		class={cn(
			'peer sticky top-0 flex h-svh shrink-0 flex-col',
			side === 'right' && 'order-last',
			className,
		)}
		style={`width: ${sidebar.width}${style ? `; ${style}` : ''}`}
		{...props}
	>
		<div
			data-sidebar="sidebar"
			class={cn(
				'flex h-full w-full min-h-0 flex-col',
				bordered &&
					variant === 'sidebar' &&
					(side === 'left' ? 'border-r border-border' : 'border-l border-border'),
			)}
		>
			{@render children?.()}
		</div>
	</div>
{:else}
	<!-- The desktop shell stays MOUNTED across the drawer breakpoint — its
	     breakpoint classes fade it out (opacity + display, allow-discrete)
	     instead of this component unmounting it, which snapped the rail away
	     the instant the window shrank. The sheet mounts alongside it below the
	     breakpoint; the hidden shell costs nothing visible (display: none). -->
	{#if sidebar.isMobile}
		<SidebarSheet {side} open={sidebar.openMobile} onClose={() => sidebar.setOpenMobile(false)}>
			{@render children?.()}
		</SidebarSheet>
	{/if}
	<SidebarShell
		bind:ref
		{side}
		{variant}
		{bordered}
		{rail}
		{railTooltipOpen}
		class={className}
		{style}
		{...props}
	>
		{@render children?.()}
	</SidebarShell>
{/if}
