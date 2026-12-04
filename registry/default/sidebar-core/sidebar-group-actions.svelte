<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 6c7bfa59 (SidebarGroupActions) -->
<script lang="ts">
	// Header action cluster: 1–3 SidebarGroupActions laid out in a row over the
	// group label's right edge. Use instead of a lone SidebarGroupAction when a
	// section needs several controls.
	import { cn } from '#lib/utils.js';
	import { TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import {
		setGroupActionsContext,
		useSidebarGroup,
		type SidebarGroupActionsProps,
	} from './sidebar-core.svelte.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: SidebarGroupActionsProps = $props();

	setGroupActionsContext(true);
	const groupContext = useSidebarGroup();
	// Svelte: the cluster reports hover to the group, for the label's chevron.
	const hover = (hovered: boolean) => () => groupContext()?.setActionHover(hovered);
</script>

<div
	bind:this={ref}
	data-sidebar="group-actions"
	class={cn(
		// right-3.5 lands the last 24px action's centre 26px from the
		// sidebar's inner edge — the rows' badge/action axis, so the header's
		// controls line up with the column below them.
		'absolute right-3.5 top-2 z-10 flex h-8 items-center gap-1',
		className,
	)}
	onpointerenter={hover(true)}
	onpointerleave={hover(false)}
	onfocusin={hover(true)}
	onfocusout={hover(false)}
	{...props}
>
	<!-- One bubble for the cluster: it glides between the actions. -->
	<TooltipGroup>{@render children?.()}</TooltipGroup>
</div>
