<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ d26eb157 (SidebarGroupAction) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import SlotElement from './slot-element.svelte';
	import {
		useGroupActionsContext,
		useSidebarGroup,
		useTriggerOpen,
		type SidebarGroupActionProps,
	} from './sidebar-core.svelte.js';

	let {
		class: className,
		render,
		children,
		style,
		ref = $bindable(null),
		...props
	}: SidebarGroupActionProps = $props();

	const shape = useShape();
	const sizeClasses = useSize();
	const inCluster = useGroupActionsContext();
	const groupContext = useSidebarGroup();
	const group = $derived(groupContext());
	const watchOpen = useTriggerOpen(() => groupContext()?.onActionToggle);

	// Svelte: the action counts itself in the label's padding while it is mounted (upstream
	// counts the header actions among the group's children).
	$effect(() => group?.registerAction());

	function attachRef(node: HTMLElement) {
		ref = node;
		const unwatch = watchOpen(node);
		return () => {
			unwatch?.();
			if (ref === node) ref = null;
		};
	}

	// Svelte: a lone action reports hover to the group, for the label's chevron; a cluster
	// reports for all of its actions.
	const reportHover = $derived(!inCluster && !!group);
</script>

<SlotElement
	{render}
	defaultTag="button"
	elementRef={attachRef}
	props={{
		type: render ? undefined : 'button',
		'data-sidebar': 'group-action',
		class: cn(
			inCluster
				? 'relative flex size-6 items-center justify-center text-muted-foreground outline-none'
				: // size-6 matches the rows' action hit-box, and right-3.5 puts that
					// 24px box's centre 26px from the sidebar's inner edge — the axis
					// the rows' badges and actions already sit on.
					'absolute right-3.5 top-3 flex size-6 items-center justify-center text-muted-foreground outline-none',
			'hover:bg-hover hover:text-foreground transition-colors duration-80',
			'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			// Normalize bare icons to the site's 1.5 stroke (library defaults
			// vary), thickening to 2 on hover — the same treatment Button's
			// icon-only span applies.
			'[&_svg]:size-[var(--icon-size)] [&_svg]:shrink-0 [&_svg]:stroke-[1.5] [&_svg]:transition-[stroke-width] [&_svg]:duration-80 hover:[&_svg]:stroke-[2]',
			shape.item,
			className,
		),
		onpointerenter: reportHover ? () => group?.setActionHover(true) : undefined,
		onpointerleave: reportHover ? () => group?.setActionHover(false) : undefined,
		onfocusin: reportHover ? () => group?.setActionHover(true) : undefined,
		onfocusout: reportHover ? () => group?.setActionHover(false) : undefined,
		...props,
		// After ...props: the spread would otherwise replace this object
		// wholesale and drop the icon-size the glyph is sized from.
		style: `--icon-size: ${sizeClasses.icon}px${style ? `; ${style}` : ''}`,
	}}
	{children}
/>
