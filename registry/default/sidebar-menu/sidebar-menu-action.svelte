<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ d26eb157 (SidebarMenuAction) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { SlotElement, useTriggerOpen } from '#lib/components/ui/sidebar-core/index.js';
	import {
		ACTION_TOP,
		useMenuActionsClusterContext,
		useMenuItemContext,
		type SidebarMenuActionProps,
	} from './sidebar-menu.svelte.js';

	let {
		class: className,
		showOnHover = false,
		render,
		children,
		onclick,
		style,
		ref = $bindable(null),
		...props
	}: SidebarMenuActionProps = $props();

	const shape = useShape();
	const sizeClasses = useSize();
	const item = useMenuItemContext();
	const cluster = useMenuActionsClusterContext();
	const inCluster = !!cluster;
	const watchOpen = useTriggerOpen(() => item?.onActionToggle);

	// A lone action registers its own slot; inside a cluster the wrapper
	// registers the whole count and each action flows in its row.
	// Svelte: inside a cluster, the action counts itself into the wrapper's count.
	$effect(() => {
		if (cluster) return cluster.register();
		if (!item) return;
		item.setActions(1, showOnHover);
		return () => item.setActions(0, false);
	});

	function attachRef(node: HTMLElement) {
		ref = node;
		const unwatch = watchOpen(node);
		return () => {
			unwatch?.();
			if (ref === node) ref = null;
		};
	}
</script>

<SlotElement
	{render}
	defaultTag="button"
	elementRef={attachRef}
	props={{
		type: render ? undefined : 'button',
		'data-sidebar': 'menu-action',
		'data-show-on-hover': showOnHover ? '' : undefined,
		class: cn(
			// right-1.5 centers the 24px hit-box on the same axis as the badge
			// (right-2 + min-w-5): both land 18px from the row's right edge.
			// With a badge on the same row the badge keeps that rightmost spot
			// and the action slides left of it. Inside a cluster the wrapper
			// owns the positioning and actions simply flow.
			inCluster
				? 'relative flex size-6 shrink-0 items-center justify-center text-muted-foreground outline-none'
				: 'absolute right-1.5 z-10 flex size-6 items-center justify-center text-muted-foreground outline-none',
			// Read from the row, not a `:has()` rule: those made Chrome
			// restyle the whole page on every DOM insertion anywhere.
			!inCluster && item?.hasBadge && 'right-8.5',
			!inCluster && ACTION_TOP,
			'hover:bg-hover hover:text-foreground transition-[color,background-color,opacity] duration-80',
			'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			// One icon size across the sidebar: row actions match the leading
			// icons and the section header's actions, all on the size ladder.
			// Normalize bare icons to the site's 1.5 stroke (library defaults
			// vary), thickening to 2 on hover — Button's icon-only treatment.
			'[&_svg]:size-[var(--icon-size)] [&_svg]:shrink-0 [&_svg]:stroke-[1.5] [&_svg]:transition-[stroke-width] [&_svg]:duration-80 hover:[&_svg]:stroke-[2]',
			shape.item,
			// Reveal on the OWN row only. A sub action must not use the
			// menu-item group — its nearest one is the parent li, which would
			// light every sibling sub action on any hover inside the sub-tree.
			!inCluster &&
				showOnHover &&
				(item?.isSubRow
					? 'opacity-0 group-hover/menu-sub-item:opacity-100 group-focus-within/menu-sub-item:opacity-100 data-[state=open]:opacity-100 aria-expanded:opacity-100'
					: // Tracks the row's own button (its peer), not the <li> — a row
						// that hosts a sub-menu wraps its children too, and hovering a
						// child should not light the parent's action.
						'opacity-0 peer-hover/menu-button:opacity-100 peer-focus-visible/menu-button:opacity-100 hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 aria-expanded:opacity-100'),
			className,
		),
		onclick: (event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) => {
			// The action often sits on a row composed via `render` — keep its
			// click from also triggering the row.
			event.stopPropagation();
			onclick?.(event);
		},
		...props,
		style: `--icon-size: ${sizeClasses.icon}px${style ? `; ${style}` : ''}`,
	}}
	{children}
/>
