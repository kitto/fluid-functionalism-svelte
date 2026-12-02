<!-- Ported from mickadesign/fluid-functionalism registry/default/fluid-hover-highlight.tsx @ 1f716642 (FluidHoverHighlight) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, presenceList, useReducedMotion } from '#lib/motion/index.js';
	import {
		resolveHighlightSource,
		resolveHighlightTransition,
		toTarget,
		type FluidHoverHighlightProps,
	} from './fluid-hover-highlight.js';

	let props: FluidHoverHighlightProps = $props();
	const fadeIn = $derived(props.fadeIn ?? true);
	const source = $derived(resolveHighlightSource(props));
	// Reads the OS media query directly, so an installed copy honours reduced
	// motion without the app wrapping anything.
	const reduceMotion = $derived.by(useReducedMotion());

	// AnimatePresence keyed on the session: the leaving node stays where it was and fades out
	// against the last rect it had, the entering one goes after it and fades in.
	const items = presenceList(() => (source.rect ? source.session : null));
</script>

{#each items.entries as entry (entry.key)}
	<div
		data-slot="fluid-hover-highlight"
		class={cn('pointer-events-none absolute left-0 top-0 bg-hover', props.class)}
		{@attach motion(() =>
			// A leaving node reads nothing but its entry, so the pointer moving on does not restart
			// its exit.
			entry.present
				? {
						initial: { opacity: fadeIn ? 0 : 1, ...toTarget(props.from ?? source.rect!) },
						animate: { opacity: 1, ...toTarget(source.rect!) },
						transition: resolveHighlightTransition(props.transition, reduceMotion),
					}
				: {
						animate: { opacity: 0, transition: spring.fast.exit },
						onAnimationComplete: () => items.done(entry.key),
					},
		)}
	>
		{@render props.children?.()}
	</div>
{/each}
