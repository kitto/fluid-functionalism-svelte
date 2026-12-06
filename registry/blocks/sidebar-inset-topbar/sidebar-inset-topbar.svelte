<!-- Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-app/inset-topbar.tsx @ 033f95e7 (SidebarInsetTopbar) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// The main region's topbar. While the sidebar is only PEEKED the trigger
	// hides (the overlay covers it anyway); after a pin it fades back in
	// slightly late, so it appears at its settled position instead of riding
	// the inset's slide.
	// ---------------------------------------------------------------------------
	import type { Snippet } from 'svelte';
	import { SidebarTrigger, useSidebar } from '#lib/components/ui/sidebar/index.js';
	import { cn } from '#lib/utils.js';

	let { children, class: className }: { children?: Snippet; class?: string } = $props();

	const sidebar = useSidebar();
</script>

<header class={cn('flex h-12 shrink-0 items-center gap-2 px-1.5', className)}>
	<SidebarTrigger
		class="transition-opacity delay-200 duration-160 {sidebar.isPeeking
			? 'opacity-0'
			: 'opacity-100'}"
	/>
	{@render children?.()}
</header>
