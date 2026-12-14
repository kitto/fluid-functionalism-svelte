<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (the corner and keyline tiles' icon swap) -->
<script lang="ts">
	// Svelte: AnimatePresence mode="wait" initial={false} around one keyed motion.span, as
	// InputCopy's icon swap: the icon on screen is `shown`; when `current` moves on, it plays its
	// exit and only then gives way to the new one, which plays its enter.
	import { untrack, type Snippet } from 'svelte';
	import type { AnimationOptions } from 'motion';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';

	let {
		current,
		transition,
		exitTransition = transition,
		class: className,
		style,
		onShown,
		children,
	}: {
		/** The icon to show (upstream's key). */
		current: string;
		transition: AnimationOptions;
		exitTransition?: AnimationOptions;
		class?: string;
		/** A fixed inline style beside the motion values. */
		style?: string;
		/** Runs as an icon mounts (upstream's ref callback on the motion.span). */
		onShown?: (slot: string) => void;
		children: Snippet<[string]>;
	} = $props();

	const HIDDEN = { opacity: 0, scale: 0.96, filter: 'blur(4px)' };
	let shown = $state(untrack(() => current));
	const leaving = $derived(shown !== current);
	let swapped = false;
	const m = (): MotionProps =>
		leaving
			? {
					animate: HIDDEN,
					transition: exitTransition,
					onAnimationComplete: () => {
						swapped = true;
						shown = current;
					},
				}
			: {
					initial: swapped ? HIDDEN : false,
					animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
					transition,
				};
</script>

{#key shown}
	<span
		class={className}
		style={motionStyle(m, () => style)}
		{@attach motion(m)}
		{@attach () => {
			onShown?.(shown);
		}}
	>
		{@render children(shown)}
	</span>
{/key}
