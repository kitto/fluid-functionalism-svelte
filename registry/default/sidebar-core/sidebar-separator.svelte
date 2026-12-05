<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 033f95e7 (SidebarSeparator) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { SidebarSectionProps } from './sidebar-core.svelte.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: SidebarSectionProps = $props();
</script>

<div
	bind:this={ref}
	data-sidebar="separator"
	role="separator"
	aria-orientation="horizontal"
	class={cn('mx-2 h-px shrink-0 bg-border', className)}
	{...props}
>
	{@render children?.()}
</div>
