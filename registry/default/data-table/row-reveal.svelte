<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (RowReveal, RowRevealPart) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { TransitionConfig } from 'svelte/transition';
	import { animate } from 'motion';
	import { spring } from '#lib/springs.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import { setRowRevealContext } from './data-table.svelte.js';

	/** A row above the table that comes and goes (the filter chips). The row
	 *  only makes room: its height springs open from 0 and back, measured
	 *  rather than "auto", with the parent's gap folded in so the table below
	 *  glides instead of jumping. What is in it enters on its own (RevealItem),
	 *  and blurs out as the row closes. On the page's first render it is
	 *  simply there. */
	let { show, children }: { show: boolean; children: Snippet } = $props();

	const reduceMotion = useReducedMotion();
	// AnimatePresence initial={false}: a row there on the page's first render
	// is simply there. Svelte: true until the component's first effect.
	let firstPass = true;
	$effect(() => {
		firstPass = false;
	});
	// Whether the row has been through its first commit: items rendered
	// before it has are arriving with the row. Reset as the row goes, so the
	// next one starts over.
	let mounted = false;
	$effect.pre(() => {
		if (!show) mounted = false;
	});
	setRowRevealContext({ withRow: () => !mounted, still: () => !mounted && firstPass });

	const clear = (el: HTMLElement) => {
		el.style.height = '';
		el.style.marginTop = '';
		el.style.overflow = '';
		el.style.opacity = '';
	};
	const gapOf = (el: HTMLElement) =>
		Number.parseFloat(getComputedStyle(el.parentElement ?? el).rowGap) || 0;

	/** Entering: as it mounts. Svelte: an attachment, run once the row is in the DOM. */
	const enter = (el: HTMLElement) => {
		mounted = true;
		if (firstPass) return;
		const gap = gapOf(el);
		const height = el.offsetHeight;
		if (reduceMotion()) {
			const fade = animate(el, { opacity: [0, 1] }, { duration: 0.12 });
			return () => fade.stop();
		}
		// Never clipped: the items time themselves to the room (they come in
		// once it is there, and are gone before it closes).
		// The start, set before this frame paints: animate() only applies its
		// first keyframe on the next one, which showed the row whole for a frame.
		el.style.height = '0px';
		el.style.marginTop = `${-gap}px`;
		const run = animate(el, { height: [0, height], marginTop: [-gap, 0] }, { ...spring.moderate });
		run.then(() => clear(el));
		// Stopped early: back to its natural size, so the next run measures
		// the real height.
		return () => {
			run.stop();
			clear(el);
		};
	};
	/** Leaving: the room closes once the items have gone (their 60ms, below). */
	const leave = (el: Element): TransitionConfig => {
		const node = el as HTMLElement;
		// Live while it leaves, as AnimatePresence leaves it (Svelte makes it inert).
		node.inert = false;
		if (reduceMotion()) {
			animate(node, { opacity: 0 }, { duration: 0.12 });
			return { duration: 120 };
		}
		const gap = gapOf(node);
		const height = node.offsetHeight;
		const delay = spring.fast.exit.duration;
		animate(
			node,
			{ height: [height, 0], marginTop: [0, -gap] },
			{ ...spring.moderate, ...spring.moderate.exit, delay },
		);
		// Leaving, the items go together, no stagger, and first: on the fast
		// tier's exit, so they are gone before the table reaches them.
		const parts = Array.from(node.querySelectorAll<HTMLElement>('[data-reveal-item] > *'));
		if (parts.length)
			animate(parts, { opacity: 0, filter: 'blur(4px)' }, { ...spring.fast.exit, ease: 'easeIn' });
		return { duration: Math.round((delay + spring.moderate.exit.duration) * 1000) };
	};
</script>

{#if show}
	<!-- The items answer to the row: they go out with it. -->
	<div {@attach enter} out:leave>
		{@render children()}
	</div>
{/if}
