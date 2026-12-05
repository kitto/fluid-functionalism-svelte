<!-- Ported from mickadesign/fluid-functionalism lib/docs/settings-toast.tsx @ 033f95e7 (ShortcutToast) -->
<script lang="ts">
	/**
	 * The toast body — rendered by Sonner inside the Toaster (which mounts within
	 * all the site providers, so the shape context resolves). Carries the
	 * tooltip's inverted colors (bg-foreground / text-background) with the
	 * pressed key as an inline-code chip on the left — same chip recipe as
	 * AskUserQuestions' inverted ShortcutChip — rather than Sonner's default
	 * styling.
	 */
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { KeyCap } from '#lib/key-cap/index.js';
	import { motion } from '#lib/motion/index.js';

	let {
		keyLabel,
		message,
		press,
	}: {
		keyLabel: string;
		message: string;
		/** Monotonic press counter — a change while visible replays the dip. */
		press: number;
	} = $props();

	const shapeClasses = useShape();

	// Pressed-state feedback for repeat presses: dip the scale, then spring
	// back. Modeled as a retargeting transition (pressed → released) rather
	// than keyframes so a press mid-release smoothly redirects instead of
	// restarting — the toast reads as a button being tapped again. spring.fast:
	// micro-interaction tier. The first render skips the dip — Sonner's own
	// entrance covers the initial appearance.
	let pressed = $state(false);
	let mounted = false;
	$effect(() => {
		void press;
		if (!mounted) {
			mounted = true;
			return;
		}
		pressed = true;
		const release = setTimeout(() => (pressed = false), 80);
		return () => clearTimeout(release);
	});
</script>

<div
	{@attach motion(() => ({ animate: { scale: pressed ? 0.95 : 1 }, transition: spring.fast }))}
	class={cn(
		'mx-auto flex h-9 w-max items-center gap-2 bg-foreground px-3 text-site-body text-background',
		shapeClasses.bg,
	)}
	style:font-variation-settings={fontWeights.normal}
>
	<KeyCap aria-hidden="true" tone="inverted" children={keyLabel} />
	<span class="[text-box:trim-both_cap_alphabetic]">{message}</span>
</div>
