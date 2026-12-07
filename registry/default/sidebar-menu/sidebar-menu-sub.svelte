<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ 033f95e7 (SidebarMenuSub) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { useMenuScopeContext, type SidebarMenuSubProps } from './sidebar-menu.svelte.js';

	let {
		class: className,
		open = true,
		children,
		ref = $bindable(null),
		...props
	}: SidebarMenuSubProps = $props();

	// The sub-menu is NOT its own highlight scope: its rows register with the
	// surrounding SidebarMenu, so one hover background glides from a parent
	// row into its children. Toggling flips the rows' visibility in place
	// (they stay registered), so the scope re-reads what is visible.
	const scope = useMenuScopeContext();
	$effect(() => {
		void open;
		untrack(() => scope?.refreshVisibility());
	});

	// Measured-height collapse: animate between 0 and the content's real
	// offsetHeight — never to "auto", which framer measures wrong under a
	// scaled ancestor.
	let contentHeight = $state<number | null>(null);
	$effect(() => {
		const el = ref;
		if (!el || typeof ResizeObserver === 'undefined') return;
		const measure = () => (contentHeight = el.offsetHeight);
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	});
	const measured = $derived(contentHeight !== null);

	// Same rule as SidebarGroup: spring only when this sub-tree itself
	// toggles. A height change coming from a nested sub collapsing inside it
	// snaps, so the wrapper tracks its content instead of chasing it with a
	// second spring and moving everything below late.
	let prevOpen = untrack(() => open);
	let toggling = $state(false);
	$effect.pre(() => {
		const next = open;
		untrack(() => {
			if (prevOpen !== next) {
				prevOpen = next;
				toggling = true;
			}
		});
	});
	const foldMotion = (): MotionProps => ({
		initial: false,
		animate: measured
			? { height: open ? contentHeight! : 0, opacity: open ? 1 : 0 }
			: { opacity: open ? 1 : 0 },
		// Do NOT simplify this to `open ? spring.moderate : …` — see the
		// toggling note above. Springing on a re-measure stacks a second
		// spring on a nested sub's own collapse.
		transition: toggling ? (open ? spring.moderate : spring.moderate.exit) : { duration: 0 },
		onAnimationComplete: () => {
			toggling = false;
		},
	});
</script>

<!-- `animate` stays defined from the first render — framer ignores an
     animate prop that appears later in the element's life. Until the
     content is measured, a closed sub collapses via the h-0 class and
     an open one keeps its natural height. -->
<div
	data-slot="sidebar-menu-sub-wrapper"
	class={cn('overflow-hidden', !measured && !open && 'h-0')}
	style={motionStyle(foldMotion)}
	{@attach motion(foldMotion)}
>
	<ul
		bind:this={ref}
		data-sidebar="menu-sub"
		data-state={open ? 'open' : 'closed'}
		aria-hidden={open ? undefined : true}
		class={cn(
			// ml-[15px] (a margin, not a translate, so the rows' measured
			// rects include it) + 1px border + pl-2 lands the sub-row label
			// (+ the row's own pl-2 = 32px) exactly on the parent label's x
			// (px-2 + 16px icon + gap-2 = 32px).
			'relative ml-[15px] flex min-w-0 flex-col gap-0.5 border-l border-border pl-2 select-none',
			className,
		)}
		{...props}
	>
		{@render children?.()}
	</ul>
</div>
