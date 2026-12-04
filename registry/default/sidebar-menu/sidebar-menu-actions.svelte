<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ 6c7bfa59 (SidebarMenuActions) -->
<script lang="ts">
	// Row-level cluster for more than one SidebarMenuAction. It owns the
	// positioning and publishes the whole count to the row, so the button
	// reserves the exact gutter the cluster occupies.
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import {
		ACTION_TOP,
		setMenuActionsClusterContext,
		useMenuItemContext,
		type SidebarMenuActionsProps,
	} from './sidebar-menu.svelte.js';

	let {
		class: className,
		showOnHover = false,
		children,
		ref = $bindable(null),
		...props
	}: SidebarMenuActionsProps = $props();

	const item = useMenuItemContext();
	// Svelte: the actions count themselves in as they mount (upstream counts its children).
	let count = $state(0);
	setMenuActionsClusterContext({
		// Untracked: each action registers from its own effect, which would otherwise depend
		// on the count it changes.
		register: () => {
			untrack(() => (count += 1));
			return () => untrack(() => (count -= 1));
		},
	});

	$effect(() => {
		item?.setActions(count, showOnHover);
		return () => item?.setActions(0, false);
	});
</script>

<div
	bind:this={ref}
	data-sidebar="menu-actions"
	data-action-open={item?.actionOpen ? '' : undefined}
	class={cn(
		'absolute right-1.5 z-10 flex items-center gap-1',
		// The badge keeps the rightmost slot; the cluster sits left of it.
		item?.hasBadge && 'right-8.5',
		ACTION_TOP,
		showOnHover &&
			(item?.isSubRow
				? 'opacity-0 transition-opacity duration-80 group-hover/menu-sub-item:opacity-100 group-focus-within/menu-sub-item:opacity-100 data-[action-open]:opacity-100'
				: // Peer-scoped for the same reason as a lone action: the row's
					// <li> also wraps its sub-menu.
					'opacity-0 transition-opacity duration-80 peer-hover/menu-button:opacity-100 peer-focus-visible/menu-button:opacity-100 hover:opacity-100 focus-within:opacity-100 data-[action-open]:opacity-100'),
		className,
	)}
	{...props}
>
	<!-- One bubble for the cluster: it glides between the actions. -->
	<TooltipGroup>{@render children?.()}</TooltipGroup>
</div>
