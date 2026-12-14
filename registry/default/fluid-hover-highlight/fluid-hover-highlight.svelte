<!-- Ported from mickadesign/fluid-functionalism registry/default/fluid-hover-highlight.tsx @ d26eb157 (FluidHoverHighlight) -->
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
	import type { ItemRect } from '#lib/hooks/use-fluid-hover.svelte.js';

	let props: FluidHoverHighlightProps = $props();
	const fadeIn = $derived(props.fadeIn ?? true);
	const source = $derived(resolveHighlightSource(props));
	// Reads the OS media query directly, so an installed copy honours reduced
	// motion without the app wrapping anything.
	const reduceMotion = $derived.by(useReducedMotion());

	// AnimatePresence keyed on the session: the leaving node stays where it was and fades out
	// against the last rect it had, the entering one goes after it and fades in.
	const items = presenceList(() => (source.rect ? source.session : null));

	// The fill's live box each frame, for a caller that draws along with it.
	// Svelte: each node reports against the last rect it had while present, as
	// each motion.div's onUpdate closes over its own render's rect upstream.
	const lastRects = new Map<number, ItemRect>();
	$effect.pre(() => {
		if (source.rect) lastRects.set(source.session, source.rect);
		const keys = new Set(items.entries.map((entry) => entry.key));
		for (const key of lastRects.keys()) if (!keys.has(key)) lastRects.delete(key);
	});
	const reporter = (key: number) => {
		const onFrame = props.onFrame;
		if (!onFrame) return undefined;
		return (latest: Record<string, number>) => {
			const rect = lastRects.get(key);
			if (!rect) return;
			const n = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
			onFrame({
				y: n(latest.y, rect.top),
				height: n(latest.height, rect.height),
				opacity: n(latest.opacity, 1),
			});
		};
	};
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
						onUpdate: reporter(entry.key),
					}
				: {
						animate: { opacity: 0, transition: spring.fast.exit },
						onAnimationComplete: () => items.done(entry.key),
						onUpdate: reporter(entry.key),
					},
		)}
	>
		{@render props.children?.()}
	</div>
{/each}
