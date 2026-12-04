<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 6c7bfa59 (SidebarGroup) -->
<script lang="ts">
	// Svelte: upstream finds the group's SidebarGroupLabel among its children and wraps
	// everything after it (but the header actions) in the collapse wrapper. A Svelte component
	// can't read its children, so the label becomes the toggle by itself, and what folds is the
	// group's SidebarGroupContent, which draws the measured-height wrapper (see
	// sidebar-group-content.svelte and DIVERGENCES.md).
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import {
		setSidebarGroupContext,
		type SidebarGroupContextValue,
		type SidebarGroupProps,
	} from './sidebar-core.svelte.js';

	let {
		class: className,
		collapsible = false,
		open: openProp = $bindable(),
		defaultOpen = true,
		onOpenChange,
		children,
		ref = $bindable(null),
		...props
	}: SidebarGroupProps = $props();

	let uncontrolledOpen = $state(untrack(() => defaultOpen));
	const open = $derived(openProp ?? uncontrolledOpen);
	const contentId = $props.id();
	function toggle() {
		const next = !open;
		uncontrolledOpen = next;
		// Svelte: `bind:open` follows.
		if (openProp !== undefined) openProp = next;
		onOpenChange?.(next);
	}

	let actionsCount = $state(0);
	let openActions = $state(0);
	let actionHover = $state(false);
	const ctx: SidebarGroupContextValue = {
		get open() {
			return open;
		},
		toggle,
		contentId,
		get actionsCount() {
			return actionsCount;
		},
		get actionOpen() {
			return openActions > 0;
		},
		// Svelte: untracked, as actions register from their own effects, which would otherwise
		// depend on the count they change.
		onActionToggle: (next) => {
			untrack(() => (openActions = Math.max(0, openActions + (next ? 1 : -1))));
		},
		registerAction: () => {
			untrack(() => (actionsCount += 1));
			return () => untrack(() => (actionsCount -= 1));
		},
		get actionHover() {
			return actionHover;
		},
		setActionHover: (hovered) => {
			actionHover = hovered;
		},
	};
	setSidebarGroupContext(() => (collapsible ? ctx : null));
</script>

<div
	bind:this={ref}
	data-sidebar="group"
	data-state={collapsible ? (open ? 'open' : 'closed') : undefined}
	class={cn('relative flex w-full min-w-0 flex-col p-2', className)}
	{...props}
>
	{@render children?.()}
</div>
