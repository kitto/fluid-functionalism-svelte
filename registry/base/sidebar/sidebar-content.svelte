<!-- Ported from mickadesign/fluid-functionalism registry/base/sidebar.tsx @ 6c7bfa59 (SidebarContent) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { useSidebar } from '#lib/components/ui/sidebar-core/index.js';
	import type { SidebarContentProps } from './sidebar.js';

	let {
		class: className,
		viewportClassName,
		children,
		ref = $bindable(null),
		...props
	}: SidebarContentProps = $props();

	const sidebar = useSidebar();
</script>

<!-- Inside the mobile sheet, the sheet's flex column owns layout and this
     region scrolls natively — a nested ScrollArea would double-scroll. The
     boundary hairline still needs a frame to ride: scroll-divider can't sit
     on the scroller itself (its own fade mask would erase the line), so the
     region is wrapped the way ScrollArea wraps its viewport on desktop. -->
{#if sidebar.isMobile}
	<div class="scroll-divider [--scroll-divider-inset:8px] flex min-h-0 w-full flex-1 flex-col">
		<div
			bind:this={ref}
			data-sidebar="content"
			class={cn('scroll-fade flex min-h-0 w-full flex-1 flex-col overflow-y-auto', className)}
			{...props}
		>
			{@render children?.()}
		</div>
	</div>
{:else}
	<!-- The scroll primitive wraps children in an inline-styled sizer that
	     sizes to content — rows would stop shrinking near the min width
	     instead of truncating, so the viewport's direct child is forced back
	     to a plain shrinkable block. -->
	<ScrollArea
		class={cn('scroll-divider min-h-0 w-full flex-1', className)}
		viewportClassName={cn('scroll-fade [&>div]:!block [&>div]:!min-w-0', viewportClassName)}
	>
		<div bind:this={ref} data-sidebar="content" class="flex w-full min-w-0 flex-col" {...props}>
			{@render children?.()}
		</div>
	</ScrollArea>
{/if}
