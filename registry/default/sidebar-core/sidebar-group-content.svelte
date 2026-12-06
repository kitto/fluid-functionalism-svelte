<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 033f95e7 (SidebarGroupContent) -->
<script lang="ts">
	// Svelte: inside a collapsible SidebarGroup this part draws upstream's collapse wrapper
	// around itself (upstream's SidebarGroup wraps everything after the label in it). Outside
	// one it is the plain div upstream renders.
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { useSidebarGroup, type SidebarSectionProps } from './sidebar-core.svelte.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: SidebarSectionProps = $props();

	const groupContext = useSidebarGroup();
	const group = $derived(groupContext());
	const open = $derived(group?.open ?? true);

	// Measured-height collapse: animate between 0 and the content's real
	// offsetHeight — never to "auto", which framer measures wrong under a
	// scaled ancestor.
	let contentEl = $state<HTMLDivElement | null>(null);
	let contentHeight = $state<number | null>(null);
	$effect(() => {
		const el = contentEl;
		if (!el || typeof ResizeObserver === 'undefined') return;
		const measure = () => (contentHeight = el.offsetHeight);
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	});
	const measured = $derived(contentHeight !== null);
	// The collapse wrapper must clip while animating, but a permanently
	// clipped box shaves the 2px focus ring off a group's first and last
	// rows — so clipping lifts once an open group has settled.
	let settled = $state(untrack(() => open));

	// Height animates only when THIS group toggles. When the measured height
	// changes underneath it instead — a nested sub-menu collapsing inside the
	// group — the wrapper must snap: a spring re-targeted every frame chases
	// the child's own animation, lands well after it, and drags everything
	// below the group along late. Tracked against the previous `open` so a
	// controlled `open` is covered too, and cleared once the toggle's
	// animation lands.
	let prevOpen = untrack(() => open);
	let toggling = $state(false);
	$effect.pre(() => {
		const next = open;
		untrack(() => {
			if (!next && settled) settled = false;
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
		// Do NOT simplify this to `open ? spring.moderate : …`. The
		// toggling arm is what stops a re-measure from springing —
		// without it a nested collapse makes this wrapper chase its own
		// child and everything below the group moves late.
		transition: toggling ? (open ? spring.moderate : spring.moderate.exit) : { duration: 0 },
		onAnimationComplete: () => {
			toggling = false;
			if (open) settled = true;
		},
	});
</script>

{#snippet content()}
	<div bind:this={ref} data-sidebar="group-content" class={cn('w-full', className)} {...props}>
		{@render children?.()}
	</div>
{/snippet}

{#if group}
	<div
		id={group.contentId}
		aria-hidden={open ? undefined : true}
		class={cn(
			open && settled ? 'overflow-visible' : 'overflow-hidden',
			!measured && !open && 'h-0',
		)}
		style={motionStyle(foldMotion)}
		{@attach motion(foldMotion)}
	>
		<div bind:this={contentEl} class="flex w-full min-w-0 flex-col">
			{@render content()}
		</div>
	</div>
{:else}
	{@render content()}
{/if}
