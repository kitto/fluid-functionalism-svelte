<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 033f95e7 (SidebarHeader) -->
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
	data-sidebar="header"
	class={cn('flex shrink-0 flex-col gap-2 p-2', className)}
	{...props}
>
	{@render children?.()}
</div>
