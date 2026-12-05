<!-- Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ 033f95e7 (ComboboxContent) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { Combobox as ComboboxPrimitive } from '@mattpilott/base-ui-svelte/combobox';
	import { cn } from '#lib/utils.js';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import { motion } from '#lib/motion/index.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { Elevated } from '#lib/elevated/index.js';
	import { popupMotionClass } from '#lib/popup/index.js';
	import { useComboboxContext, type ComboboxContentProps } from './combobox.js';

	let {
		class: className,
		children,
		side = 'bottom',
		align = 'start',
		sideOffset = 6,
		collisionBoundary,
		collisionPadding,
		ref = $bindable(null),
	}: ComboboxContentProps = $props();

	const ctx = useComboboxContext();
	const { actionsRef, anchorRef } = ctx;
	const shape = usePopupShape();

	// Release Base UI's deferred unmount once the exit tween has played.
	// onAnimationComplete on the motion.div is the primary signal; this
	// timeout is a fallback for throttled/background tabs where rAF-driven
	// animation callbacks can stall. The popup exits with spring.fast, so the
	// fallback tracks that tier's exit duration plus a safety buffer.
	$effect(() => {
		if (ctx.open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), exitFallbackMs(spring.fast));
		return () => clearTimeout(id);
	});

	type ElementProps = { children?: Snippet } & Record<string, unknown>;
</script>

<ComboboxPrimitive.Portal>
	<!-- The whole field (input group or chips container) is the anchor,
	     so the list spans it edge to edge. -->
	<ComboboxPrimitive.Positioner
		anchor={() => anchorRef.current}
		{side}
		{align}
		{sideOffset}
		collisionBoundary={collisionBoundary ?? undefined}
		{collisionPadding}
		class="z-[var(--z-popover,60)] outline-none"
	>
		<!-- The close held Base UI's unmount (preventUnmountOnClose); release it once
		     the exit spring has finished so the close animation fully plays. -->
		<div
			class={popupMotionClass}
			{@attach motion(() => ({
				initial: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
				animate: ctx.open
					? { opacity: 1, y: 0, scaleY: 1 }
					: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
				transition: ctx.open ? spring.fast : spring.fast.exit,
				onAnimationComplete: () => {
					if (!ctx.open) actionsRef.current?.unmount();
				},
			}))}
		>
			<ComboboxPrimitive.Popup>
				{#snippet render({ children: popupChildren, ...popupProps }: ElementProps)}
					<Elevated
						offset={2}
						shadowLevel={3}
						bind:ref
						{...mergeProps(popupProps, {
							class: cn(
								// min-w tracks the field via the Positioner's --anchor-width
								// var; the list inside owns padding and scrolling.
								`flex flex-col min-w-[var(--anchor-width)] max-h-[min(300px,var(--available-height))] overflow-hidden ${shape.container} select-none outline-none`,
								className,
							),
						})}
					>
						{@render popupChildren?.()}
					</Elevated>
				{/snippet}
				{@render children()}
			</ComboboxPrimitive.Popup>
		</div>
	</ComboboxPrimitive.Positioner>
</ComboboxPrimitive.Portal>
