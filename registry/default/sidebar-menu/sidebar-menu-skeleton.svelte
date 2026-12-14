<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ d26eb157 (SidebarMenuSkeleton) -->
<script lang="ts" module>
	// Deterministic width cycle (not Math.random) so server and client render the
	// same markup — a random width per render is a hydration mismatch.
	const SKELETON_WIDTHS = ['62%', '74%', '55%', '82%', '68%'];
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { SidebarMenuSkeletonProps } from './sidebar-menu.svelte.js';

	let {
		class: className,
		showIcon = false,
		ref = $bindable(null),
		...props
	}: SidebarMenuSkeletonProps = $props();

	const sizeClasses = useSize();
	const id = $props.id();
	let sum = 0;
	for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
	const width = SKELETON_WIDTHS[sum % SKELETON_WIDTHS.length];
</script>

<div
	bind:this={ref}
	data-sidebar="menu-skeleton"
	class={cn(
		'flex items-center gap-2 px-2',
		sizeClasses.variant === 'compact' ? 'h-7' : 'h-8',
		className,
	)}
	{...props}
>
	{#if showIcon}
		<div
			data-sidebar="menu-skeleton-icon"
			class="size-4 shrink-0 animate-pulse rounded-md bg-hover"
		></div>
	{/if}
	<div
		data-sidebar="menu-skeleton-text"
		class="h-4 flex-1 animate-pulse rounded-md bg-hover"
		style:max-width={width}
	></div>
</div>
