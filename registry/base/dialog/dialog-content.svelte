<!-- Ported from mickadesign/fluid-functionalism registry/base/dialog.tsx @ 033f95e7 (DialogContent) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { Dialog as DialogPrimitive } from '@mattpilott/base-ui-svelte/dialog';
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import { motion } from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { SurfaceProvider, useSurface } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { DIALOG_OFFSET, useDialogExit, type DialogContentProps } from './dialog.js';

	let {
		class: className,
		children,
		size = 'sm',
		container,
		showCloseButton = true,
		position = 'center',
		style,
		ref = $bindable(null),
		...props
	}: DialogContentProps = $props();

	const icons = useIcons();
	const shape = useShape();
	const substrate = $derived.by(useSurface());
	const dialogLevel = $derived(Math.min(substrate + DIALOG_OFFSET, 8));
	// The size ladder narrows the dialog one notch in compact regions —
	// width only, the padding stays put (see /docs/sizes).
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');

	// No `{#if open}` here: Base UI's `DialogPrimitive.Popup` handles
	// mount/unmount itself. The close holds the unmount (see usePopupExit) and
	// the popup's onAnimationComplete releases it once the exit spring ends.
	// This timeout is the fallback for throttled tabs, where rAF-driven
	// animation callbacks can stall.
	const exit = useDialogExit();
	const exitOpen = $derived(exit?.open ?? true);
	const exitActionsRef = exit?.actionsRef;
	$effect(() => {
		if (exitOpen) return;
		const id = setTimeout(() => exitActionsRef?.current?.unmount(), exitFallbackMs(spring.slow));
		return () => clearTimeout(id);
	});

	/** Base UI's inline style first, then the consumer's. */
	function joinStyles(...styles: unknown[]) {
		return (
			styles.filter((s): s is string => typeof s === 'string' && s.trim() !== '').join('; ') ||
			undefined
		);
	}
</script>

<DialogPrimitive.Portal container={container ?? undefined}>
	<DialogPrimitive.Backdrop>
		{#snippet render({ children: _children, style: _style, ...backdropProps }, state)}
			<div
				{...backdropProps as HTMLAttributes<HTMLDivElement>}
				class={cn(
					container ? 'absolute' : 'fixed',
					'inset-0 z-[var(--z-overlay,40)] bg-black/40 dark:bg-black/80',
				)}
				{@attach motion(() => {
					const exiting = state.transitionStatus === 'ending';
					return {
						initial: { opacity: 0 },
						animate: { opacity: exiting ? 0 : 1 },
						transition: exiting ? spring.slow.exit : spring.slow,
					};
				})}
			></div>
		{/snippet}
	</DialogPrimitive.Backdrop>
	<DialogPrimitive.Popup bind:ref>
		{#snippet render({ children: _children, style: baseStyle, ...popupProps }, state)}
			<!-- Base UI's props first (data attrs, ref, role, etc.)… then the
			     consumer's `<DialogContent>` props (class, event handlers,
			     data-*, etc.) land on the visible element. -->
			<div
				{...popupProps as HTMLAttributes<HTMLDivElement>}
				{...props}
				class={cn(
					container ? 'absolute' : 'fixed',
					'left-1/2 z-[var(--z-modal,50)] w-[calc(100%-2rem)]',
					position === 'top' ? 'top-[12dvh]' : 'top-1/2',
					surfaceClasses(dialogLevel),
					'p-6 focus:outline-none',
					size === 'sm' && (compact ? 'max-w-[360px]' : 'max-w-[400px]'),
					size === 'lg' && (compact ? 'max-w-[480px]' : 'max-w-[540px]'),
					size === 'xl' && (compact ? 'max-w-[800px]' : 'max-w-[880px]'),
					shape.container,
					className,
				)}
				style={joinStyles(baseStyle, style)}
				{@attach motion(() => {
					const exiting = state.transitionStatus === 'ending';
					return {
						initial: { opacity: 0, scale: 0.97, x: '-50%', y: position === 'top' ? 0 : '-50%' },
						animate: {
							opacity: exiting ? 0 : 1,
							scale: exiting ? 0.97 : 1,
							x: '-50%',
							y: position === 'top' ? 0 : '-50%',
						},
						transition: exiting ? spring.slow.exit : spring.slow,
						onAnimationComplete: () => {
							if (state.transitionStatus === 'ending') exitActionsRef?.current?.unmount();
						},
					};
				})}
			>
				<SurfaceProvider value={dialogLevel}>
					{@render children?.()}
					{#if showCloseButton}
						<DialogPrimitive.Close>
							{#snippet render({ children: _closeChildren, class: closeClass, ...closeProps })}
								<Button
									variant="ghost"
									size="icon-sm"
									{...closeProps}
									class={cn('absolute right-3 top-3', closeClass as string | undefined)}
								>
									<icons.x />
									<span class="sr-only">Close</span>
								</Button>
							{/snippet}
						</DialogPrimitive.Close>
					{/if}
				</SurfaceProvider>
			</div>
		{/snippet}
	</DialogPrimitive.Popup>
</DialogPrimitive.Portal>
