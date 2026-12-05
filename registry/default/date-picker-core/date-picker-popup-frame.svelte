<!-- Ported from mickadesign/fluid-functionalism registry/default/date-picker-core.tsx @ 033f95e7 (DatePickerPopupFrame) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion } from '#lib/motion/index.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { Elevated } from '#lib/elevated/index.js';
	import { popupMotionClass } from '#lib/popup/index.js';

	/**
	 * The popup surface both flavors render inside their positioner: the spring
	 * scale-in, the elevated card, and the exit that holds the unmount until it
	 * finishes. `onExitComplete` releases the flavor's deferred unmount.
	 */
	let {
		open,
		onExitComplete,
		class: className,
		ref = $bindable(null),
		children,
	}: {
		open: boolean;
		onExitComplete: () => void;
		class?: string;
		/** Svelte: bindable (`bind:ref`), for forwardRef. */
		ref?: HTMLDivElement | null;
		children: Snippet;
	} = $props();

	const shape = usePopupShape();
</script>

<div
	class={cn('outline-none', popupMotionClass)}
	{@attach motion(() => ({
		initial: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
		animate: open
			? { opacity: 1, y: 0, scaleY: 1 }
			: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
		transition: open ? spring.fast : spring.fast.exit,
		onAnimationComplete: () => {
			if (!open) onExitComplete();
		},
	}))}
>
	<Elevated
		bind:ref
		offset={2}
		shadowLevel={3}
		data-slot="date-picker-popup"
		class={cn(shape.container, 'outline-none select-none', className)}
	>
		{@render children()}
	</Elevated>
</div>
