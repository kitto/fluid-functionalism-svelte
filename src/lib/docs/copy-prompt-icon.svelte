<!-- Ported from mickadesign/fluid-functionalism lib/docs/copy-prompt-button.tsx @ d26eb157 (CopyPromptIcon) -->
<script lang="ts">
	/**
	 * The button's leading icon: the copy glyph, crossfading to a check while
	 * the prompt was just copied. Both glyphs share one cell the size of the
	 * icon, so the slot the Button lays out never changes. The glyph leaving
	 * fades, blurs to 4px, and scales to 0.6 over the tier's exit token, eased
	 * in; the one arriving does the reverse over the tier's full duration,
	 * eased out, so an appear always outlasts a disappear (0.08s vs 0.06s).
	 * Both are tweens: a spring settles visibly sooner than its nominal
	 * duration, which would invert that order. Reduced motion swaps in place.
	 */
	import { getContext } from 'svelte';
	import type { IconComponentProps } from '#lib/icon-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { spring } from '#lib/springs.js';
	import { motion, motionStyle, useReducedMotion, type MotionProps } from '#lib/motion/index.js';
	import { CopiedContext } from './copy-prompt.js';

	let { size = 16, strokeWidth, class: className }: IconComponentProps = $props();

	/** Whether the prompt was just copied: the Button renders this icon from a
	 *  component, so the state can't ride a prop. */
	const copied = getContext<(() => boolean) | undefined>(CopiedContext) ?? (() => false);
	const icons = useIcons();
	const CopyIcon = $derived(icons.copy);
	const CheckIcon = $derived(icons.check);
	const reduced = $derived.by(useReducedMotion());

	const SHOWN = { opacity: 1, scale: 1, filter: 'blur(0px)' };
	const HIDDEN = { opacity: 0, scale: 0.6, filter: 'blur(4px)' };
	const enter = $derived(
		reduced
			? { duration: 0 }
			: { type: 'tween' as const, duration: spring.fast.duration, ease: 'easeOut' as const },
	);
	const leave = $derived(
		reduced
			? { duration: 0 }
			: { type: 'tween' as const, ...spring.fast.exit, ease: 'easeIn' as const },
	);
	const copyIconMotion = (): MotionProps => ({
		initial: false,
		animate: copied() ? HIDDEN : SHOWN,
		transition: copied() ? leave : enter,
	});
	const checkIconMotion = (): MotionProps => ({
		initial: false,
		animate: copied() ? SHOWN : HIDDEN,
		transition: copied() ? enter : leave,
	});
</script>

<span class="grid shrink-0" style:width="{size}px" style:height="{size}px">
	<span
		class="col-start-1 row-start-1 flex"
		style={motionStyle(copyIconMotion)}
		{@attach motion(copyIconMotion)}
	>
		<CopyIcon {size} {strokeWidth} class={className} />
	</span>
	<span
		class="col-start-1 row-start-1 flex"
		style={motionStyle(checkIconMotion)}
		{@attach motion(checkIconMotion)}
	>
		<CheckIcon {size} {strokeWidth} class={className} />
	</span>
</span>
