<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (RevealItem) -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { spring } from '#lib/springs.js';
	import type { AnimationOptions } from 'motion';
	import {
		motion,
		motionStyle,
		presence,
		useReducedMotion,
		type MotionTarget,
		type MotionProps,
	} from '#lib/motion/index.js';
	import {
		ITEM_HIDDEN,
		ITEM_POPUP_WAIT,
		ITEM_ROW_WAIT,
		ITEM_SHOWN,
		ITEM_STAGGER,
		ITEM_STAGGER_CAP,
		setRevealWait,
		useRowRevealContext,
	} from './data-table.svelte.js';

	/** One thing in a revealed row (a chip, the + after them). It enters on
	 *  its own when it arrives, with its row or into one already there, and
	 *  blurs out when removed (given an `exit`). The outer box is the one that
	 *  slides when its neighbors come and go; the inner one carries the enter,
	 *  so the two never write the same transform.
	 *  Svelte: `exit` for AnimatePresence mode="popLayout" around it: the outer
	 *  box leaves the flow at once, the inner one plays the exit. */
	let {
		id,
		order = 0,
		after = false,
		exit,
		ref = $bindable(null),
		children,
	}: {
		id: string;
		order?: number;
		/** What closes the row (the +): one step after the last item. */
		after?: boolean;
		/** The exit, as `exit` on the item's motion element. */
		exit?: MotionTarget & { transition?: AnimationOptions };
		ref?: HTMLSpanElement | null;
		children: Snippet;
	} = $props();

	const row = useRowRevealContext();
	const reduceMotion = useReducedMotion();
	// Read once, as it mounts.
	const start = { still: !row || row.still(), withRow: !!row?.withRow() };
	// The cap holds for the items; what closes the row still comes one
	// step after the last of them, so it reads as the end of the run.
	const stagger = $derived(
		after
			? Math.min(Math.max(order - 1, 0) * ITEM_STAGGER, ITEM_STAGGER_CAP) + ITEM_STAGGER
			: Math.min(order * ITEM_STAGGER, ITEM_STAGGER_CAP),
	);
	const delay = untrack(() => (start.withRow ? ITEM_ROW_WAIT + stagger : 0));
	let landed = $state(start.still);
	setRevealWait(() => (landed || reduceMotion() ? 0 : ITEM_POPUP_WAIT + delay * 1000));
	// Leaving, the outer box only holds still out of the flow for as long as
	// the inner one's exit runs.
	const hold = $derived({ opacity: 1, transition: exit?.transition ?? spring.moderate.exit });
	const none = { exit: {}, transition: { duration: 0 } };
	const itemMotion = (): MotionProps => ({
		initial: start.still || reduceMotion() ? false : ITEM_HIDDEN,
		animate: ITEM_SHOWN,
		transition: { ...spring.moderate, delay },
		onAnimationComplete: () => (landed = true),
	});
</script>

<span
	bind:this={ref}
	data-reveal-item={id}
	class="inline-flex min-w-0 max-w-full"
	out:presence={exit ? { exit: hold, pop: true } : none}
>
	<span
		class="inline-flex min-w-0 max-w-full origin-left"
		style={motionStyle(itemMotion)}
		{@attach motion(itemMotion)}
		out:presence={exit ? { exit, transition: { ...spring.moderate } } : none}
	>
		{@render children()}
	</span>
</span>
