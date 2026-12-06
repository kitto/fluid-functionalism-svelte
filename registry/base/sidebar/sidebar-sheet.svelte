<!-- Ported from mickadesign/fluid-functionalism registry/base/sidebar.tsx @ 033f95e7 (SidebarSheet) -->
<script lang="ts">
	// ─── Mobile sheet ────────────────────────────────────────────────────────
	//
	// Built on Base UI Dialog rather than Base UI Drawer: Drawer's
	// swipe-to-dismiss writes inline `transform` + `--drawer-swipe-movement-*`
	// CSS vars onto its Popup and expects CSS-transition choreography (plus a
	// mandatory <Drawer.Viewport>), which fights Motion's transform
	// management on the same element. Dialog provides everything we actually
	// need — scroll lock, focus trap, focus restore, Esc + outside-click
	// dismissal — while leaving the slide animation to Motion.
	import { untrack } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Dialog as DialogPrimitive } from '@mattpilott/base-ui-svelte/dialog';
	import { cn } from '#lib/utils.js';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import { motion, useReducedMotion } from '#lib/motion/index.js';
	import { SurfaceProvider, useSurface } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import { useSidebar } from '#lib/components/ui/sidebar-core/index.js';
	import type { SidebarSheetProps } from './sidebar.js';

	let { side, open, onClose, children }: SidebarSheetProps = $props();

	const sidebar = useSidebar();
	// Reduced motion drops the slide (the movement) but keeps the scrim's
	// opacity fade — the state change stays legible without the travel.
	const reduceMotion = $derived.by(useReducedMotion());
	// The panel takes initial focus itself. Left to the primitive, the focus
	// trap lands on the first focusable child — the top nav row — which reads
	// as a selected item the moment the drawer opens, and Chrome grants
	// :focus-visible to script-driven focus so it shows the keyboard ring too.
	const panelRef: { current: HTMLElement | null } = { current: null };
	const substrate = $derived.by(useSurface());
	const level = $derived(Math.min(substrate + 2, 8));
	// The primitive tears its portal down the moment it closes, so the dialog
	// is held open through the exit: `open` drives the slide, and `held` keeps
	// the root mounted until the spring lands.
	let held = $state(untrack(() => open));
	$effect.pre(() => {
		if (open && !untrack(() => held)) held = true;
	});
	const visible = $derived(open);
	const exiting = $derived(!open && held);

	const finishClose = () => (held = false);

	// Fallback: rAF-driven animation callbacks stall in throttled tabs.
	$effect(() => {
		if (!exiting) return;
		const id = setTimeout(finishClose, exitFallbackMs(spring.moderate));
		return () => clearTimeout(id);
	});

	const offscreen = $derived(side === 'left' ? '-100%' : '100%');

	function attachPanel(node: HTMLElement) {
		panelRef.current = node;
		return () => {
			if (panelRef.current === node) panelRef.current = null;
		};
	}

	/** Base UI's inline style first, then the panel's width. */
	const joinStyles = (...styles: unknown[]) =>
		styles.filter((s): s is string => typeof s === 'string' && s.trim() !== '').join('; ') ||
		undefined;
</script>

<!-- Svelte: a no-op setter keeps the Root controlled, as in Base UI (PORTING.md, Controlled roots). -->
<DialogPrimitive.Root
	bind:open={() => open || held, () => {}}
	onOpenChange={(nextOpen: boolean) => {
		if (!nextOpen) onClose();
	}}
>
	<DialogPrimitive.Portal>
		<!-- Scrim: an always-on bg-black/40 base that stays visible for
		     system-dark users (`dark:` only matches the explicit .dark class),
		     boosted to /80 in explicit dark mode. -->
		<DialogPrimitive.Backdrop>
			{#snippet render({ children: _children, style: _style, ...backdropProps })}
				<div
					{...backdropProps as HTMLAttributes<HTMLDivElement>}
					class="fixed inset-0 bg-black/40 dark:bg-black/80 z-[var(--z-overlay,40)]"
					{@attach motion(() => ({
						initial: { opacity: 0 },
						animate: { opacity: visible ? 1 : 0 },
						transition: visible ? { duration: spring.moderate.duration } : spring.moderate.exit,
					}))}
				></div>
			{/snippet}
		</DialogPrimitive.Backdrop>

		<DialogPrimitive.Popup aria-label="Sidebar" initialFocus={panelRef}>
			{#snippet render({ children: _children, style: baseStyle, ...popupProps })}
				<!-- Merge, don't replace: the primitive needs its own handle on
				     the panel as much as initialFocus needs ours. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div
					{...popupProps as HTMLAttributes<HTMLDivElement>}
					{@attach attachPanel}
					tabindex={-1}
					data-sidebar="sidebar"
					data-mobile="true"
					data-side={side}
					class={cn(
						'fixed inset-y-0 z-[var(--z-modal,50)] flex flex-col overflow-hidden outline-none',
						!visible && 'pointer-events-none',
						side === 'left' ? 'left-0' : 'right-0',
						surfaceClasses(level, 3),
					)}
					style={joinStyles(baseStyle, `width: ${sidebar.widthMobile}`)}
					{@attach motion(() => ({
						initial: { x: offscreen },
						// spring.moderate: critically damped, so the panel decelerates
						// into x: 0 without overshooting and exposing the page behind
						// its leading edge.
						animate: { x: visible ? 0 : offscreen },
						transition: reduceMotion
							? { duration: 0 }
							: visible
								? spring.moderate
								: spring.moderate.exit,
						onAnimationComplete: () => {
							if (exiting) finishClose();
						},
					}))}
				>
					<SurfaceProvider value={level}>{@render children?.()}</SurfaceProvider>
				</div>
			{/snippet}
		</DialogPrimitive.Popup>
	</DialogPrimitive.Portal>
</DialogPrimitive.Root>
