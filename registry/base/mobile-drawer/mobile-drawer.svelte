<!-- Ported from mickadesign/fluid-functionalism registry/base/mobile-drawer.tsx @ 033f95e7 (MobileDrawer) -->
<script lang="ts">
	// Built on Base UI Dialog rather than Base UI Drawer: Drawer's
	// swipe-to-dismiss writes inline `transform` + `--drawer-swipe-movement-*`
	// CSS vars onto its Popup and expects CSS-transition choreography (plus a
	// mandatory <Drawer.Viewport>), which fights Motion's transform
	// management on the same element. Dialog provides everything we actually
	// need — scroll lock (scrollbar-gap safe, blocks iOS touch scrolling),
	// focus trap, focus restore timed after close, Esc + outside-click
	// dismissal — while leaving the slide animation to Motion.
	import type { HTMLAttributes } from 'svelte/elements';
	import { Dialog as DialogPrimitive } from '@mattpilott/base-ui-svelte/dialog';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import { motion } from '#lib/motion/index.js';
	import { SurfaceProvider, useSurface } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import { usePopupExit } from './use-popup-exit.svelte.js';
	import type { MobileDrawerActions, MobileDrawerProps } from './mobile-drawer.js';

	let { open, onClose, children, triggerRef }: MobileDrawerProps = $props();

	const substrate = $derived.by(useSurface());
	const level = $derived(Math.min(substrate + 2, 8));

	// A close holds Base UI's unmount until the Motion exit tween below
	// has played (see usePopupExit). The drawer only reports closes: opening
	// is the parent's job.
	const popupExit = usePopupExit<MobileDrawerActions>(
		() => open,
		(next) => {
			if (!next) onClose();
		},
	);
	const actionsRef = popupExit.actionsRef;

	// Fallback release for the deferred unmount: onAnimationComplete on the
	// panel is the primary signal, but rAF-driven animation callbacks can
	// stall in throttled/background tabs. The longest exit tween is
	// spring.moderate.exit (backdrop), so the fallback tracks that tier's exit
	// duration plus a safety buffer.
	$effect(() => {
		if (open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), exitFallbackMs(spring.moderate));
		return () => clearTimeout(id);
	});
</script>

<!-- Svelte: a no-op setter keeps the Root controlled, as in Base UI (PORTING.md, Controlled roots). -->
<DialogPrimitive.Root
	bind:open={() => popupExit.rootOpen, () => {}}
	onOpenChange={popupExit.onOpenChange}
	actionsRef={popupExit.actionsRef}
>
	<DialogPrimitive.Portal>
		<!-- Overlay — same scrim as the library's dialogs: an always-on
		     bg-black/40 base that stays visible for system-dark users (the
		     `dark:` variant only matches the explicit .dark class), boosted
		     to /80 in explicit dark mode. -->
		<DialogPrimitive.Backdrop>
			{#snippet render({ children: _children, style: _style, ...backdropProps })}
				<div
					{...backdropProps as HTMLAttributes<HTMLDivElement>}
					class="fixed inset-0 bg-black/40 dark:bg-black/80 z-[var(--z-overlay,40)]"
					{@attach motion(() => ({
						initial: { opacity: 0 },
						animate: { opacity: open ? 1 : 0 },
						transition: open ? { duration: 0.16 } : spring.moderate.exit,
					}))}
				></div>
			{/snippet}
		</DialogPrimitive.Backdrop>

		<!-- Panel -->
		<DialogPrimitive.Popup aria-label="Navigation" finalFocus={triggerRef}>
			{#snippet render({ children: _children, style: baseStyle, ...popupProps })}
				<div
					{...popupProps as HTMLAttributes<HTMLDivElement>}
					class={`fixed top-0 left-0 bottom-0 w-64 ${surfaceClasses(level, 3)} z-[var(--z-modal,50)] overflow-y-auto p-4`}
					style={baseStyle as string | undefined}
					{@attach motion(() => ({
						initial: { x: '-100%' },
						animate: { x: open ? 0 : '-100%' },
						// spring.moderate: critically damped, so the panel decelerates
						// into x: 0 without overshooting (a bounce briefly exposed the
						// page background through the gap on the left edge).
						transition: open ? spring.moderate : spring.moderate.exit,
						// Release Base UI's deferred unmount once the exit tween has
						// finished so the close animation fully plays.
						onAnimationComplete: () => {
							if (!open) actionsRef.current?.unmount();
						},
					}))}
				>
					<SurfaceProvider value={level}>{@render children()}</SurfaceProvider>
				</div>
			{/snippet}
		</DialogPrimitive.Popup>
	</DialogPrimitive.Portal>
</DialogPrimitive.Root>
