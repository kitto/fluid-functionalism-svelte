<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ 033f95e7 (SidebarMenuBadge) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import {
		BADGE_TOP,
		useMenuItemContext,
		type SidebarMenuBadgeProps,
	} from './sidebar-menu.svelte.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: SidebarMenuBadgeProps = $props();

	const item = useMenuItemContext();
	const sizeClasses = useSize();
	const lit = $derived(item?.isActiveRow ?? false);

	$effect(() => {
		item?.setHasBadge(true);
		return () => item?.setHasBadge(false);
	});
</script>

<div
	bind:this={ref}
	data-sidebar="menu-badge"
	class={cn(
		'pointer-events-none absolute right-2 z-10 flex h-5 min-w-5 items-center justify-center px-1 tabular-nums',
		BADGE_TOP,
		typeClass('micro', sizeClasses.variant),
		'transition-[color,font-variation-settings] duration-80',
		lit ? 'text-foreground' : 'text-muted-foreground',
		className,
	)}
	style:font-variation-settings={lit ? fontWeights.semibold : fontWeights.normal}
	{...props}
>
	{@render children?.()}
</div>
