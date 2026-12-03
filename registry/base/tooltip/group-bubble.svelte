<!-- Ported from mickadesign/fluid-functionalism registry/base/tooltip.tsx @ 6c7bfa59 (GroupBubble) -->
<script lang="ts">
	// A grouped tooltip's bubble. The first one in enters like any tooltip. One
	// that opens while a neighbor's is still up starts from that bubble's shape
	// and glides to its own: each tooltip keeps its own popup, placed by the
	// primitive, and the dark shape and the label are handed from one to the
	// next, so the row reads as a single bubble.
	import { flushSync, untrack, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { animate, cancelFrame, frame, styleEffect } from 'motion';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import {
		createBubbleValues,
		inDescriptionCopy,
		placedSide,
		GROUP_HOLD_MS,
		bubbleText,
		type BubbleTransition,
		type GroupEntry,
		type GroupStore,
		type MotionValue,
		type TooltipSide,
	} from './tooltip.svelte.js';

	let {
		store,
		open,
		content,
		side,
		class: className,
		onExited,
	}: {
		store: GroupStore;
		open: boolean;
		content: Snippet;
		side: TooltipSide;
		class?: string;
		onExited: () => void;
	} = $props();

	const shape = useShape();
	const reduceMotion = $derived.by(useReducedMotion());
	let boxRef = $state<HTMLDivElement | null>(null);
	let shapeRef = $state<HTMLDivElement | null>(null);
	let previous = $state<Snippet | null>(null);
	const mv = createBubbleValues();
	// Svelte: props are read live, so upstream's `latest` ref is the props themselves.
	const live: {
		entry: GroupEntry | null;
		runs: { stop: () => void }[];
		hold?: ReturnType<typeof setTimeout>;
		released: boolean;
	} = { entry: null, runs: [], released: false };

	$effect(() => {
		const isOpen = open;
		return untrack(() => run(isOpen));
	});

	function run(isOpen: boolean): (() => void) | undefined {
		const box = boxRef;
		const shapeEl = shapeRef;
		if (!box || !shapeEl || inDescriptionCopy(box)) return;
		const state = live;

		const settle = () => {
			clearTimeout(state.hold);
			for (const run of state.runs) run.stop();
			state.runs = [];
		};
		const play = (
			value: MotionValue<number>,
			to: number,
			transition: BubbleTransition,
			onComplete?: () => void,
		) => {
			state.runs.push(animate(value, to, { ...transition, onComplete }));
		};

		const me = (state.entry ??= {
			shape: shapeEl,
			content: () => content,
			isOpen: () => open,
			// The next bubble took this one's place: gone at once, no fade.
			release: () => {
				settle();
				state.released = true;
				mv.opacity.set(0);
				onExited();
			},
			// The next bubble opened on another side: fade out now, no hold.
			leave: () => {
				settle();
				exit();
			},
		});

		// The tooltip's own entrance: fade in, 4px toward the trigger.
		const enter = () => {
			const from = side;
			const still = reduceMotion;
			for (const value of [mv.left, mv.right, mv.top, mv.bottom, mv.rideX, mv.rideY]) {
				value.set(0);
			}
			mv.label.set(1);
			mv.previous.set(0);
			mv.slide.set(still ? 0 : from === 'top' || from === 'left' ? 4 : -4);
			play(mv.slide, 0, spring.fast);
			play(mv.opacity, 1, spring.fast);
		};

		// Start as the bubble being replaced, then spring to this one's own box.
		// Insets move the shape (a scale would bend its corners), the labels ride
		// its center and crossfade.
		const glide = (from: GroupEntry) => {
			const a = from.shape.getBoundingClientRect();
			const previousContent = from.content();
			from.release();
			const b = box.getBoundingClientRect();
			// Client rects are in screen pixels; a scaled ancestor shrinks them.
			const scale = b.width / box.offsetWidth || 1;
			previous = previousContent;
			flushSync();
			const moves: [MotionValue<number>, number][] = [
				[mv.left, (a.left - b.left) / scale],
				[mv.right, (b.right - a.right) / scale],
				[mv.top, (a.top - b.top) / scale],
				[mv.bottom, (b.bottom - a.bottom) / scale],
				[mv.rideX, (a.left + a.right - b.left - b.right) / 2 / scale],
				[mv.rideY, (a.top + a.bottom - b.top - b.bottom) / 2 / scale],
			];
			for (const [value, start] of moves) {
				if (reduceMotion) {
					value.set(0);
				} else {
					value.set(start);
					play(value, 0, spring.fast);
				}
			}
			mv.slide.set(0);
			mv.opacity.set(1);
			mv.label.set(0);
			play(mv.label, 1, spring.fast);
			mv.previous.set(1);
			play(mv.previous, 0, spring.fast.exit, () => (previous = null));
		};

		const exit = () => {
			// A neighbor that opens from here on enters on its own.
			if (store.get() === me) store.set(null);
			play(mv.opacity, 0, spring.fast.exit, () => {
				if (!open) onExited();
			});
		};

		if (isOpen) {
			settle();
			state.released = false;
			const shown = store.get();
			if (!shown) {
				enter();
				store.set(me);
				// Placed a microtask after the commit: the group's side from here on.
				const frame = requestAnimationFrame(() => {
					store.setSide(placedSide(box));
				});
				return () => cancelAnimationFrame(frame);
			}
			if (shown === me) {
				// Reopened during its own hold: it never left.
				play(mv.slide, 0, spring.fast);
				play(mv.opacity, 1, spring.fast);
				return;
			}
			// A neighbor is showing. Stay hidden until the primitive has placed
			// this popup (a microtask after the commit), then take over from it.
			// Svelte: in Motion's frame loop rather than a bare animation frame. Svelte removes the
			// released bubble before the next paint, where React's removal waits a frame, so the
			// new bubble's start shape has to be drawn in this same frame: Motion's render step
			// runs after its update step, while a bare frame's values only draw on the next one.
			mv.opacity.set(0);
			const takeOver = frame.update(() => {
				const from = store.get();
				const placed = placedSide(box);
				store.set(me);
				store.setSide(placed);
				if (!from || from === me || from.isOpen() || !from.shape.isConnected) {
					enter();
				} else if (placedSide(from.shape) === placed) {
					glide(from);
				} else {
					// This one flipped to the other side of its trigger. A glide from
					// there would cross the button, so the two swap with a fade, and
					// the group stays on this side.
					from.leave();
					enter();
				}
			});
			return () => cancelFrame(takeOver);
		}

		if (state.released) return;
		if (store.get() !== me) {
			exit();
			return;
		}
		state.hold = setTimeout(exit, GROUP_HOLD_MS);
		return () => clearTimeout(state.hold);
	}

	$effect(() => {
		const state = live;
		return () => {
			clearTimeout(state.hold);
			for (const run of state.runs) run.stop();
			if (state.entry && store.get() === state.entry) store.set(null);
		};
	});

	const label = $derived(cn(bubbleText, 'relative', className));

	// Svelte: Motion's `styleEffect` draws the motion values that upstream hands `motion.div`'s
	// style. The box also starts at its opacity, and the shape at its insets, inline, so
	// neither paints before Motion's first frame.
	const drive =
		(values: () => Record<string, MotionValue<number>>): Attachment<HTMLElement> =>
		(node) =>
			styleEffect(node, values());
</script>

<div
	bind:this={boxRef}
	class="relative"
	style:opacity={mv.opacity.get()}
	{@attach drive(() => ({
		opacity: mv.opacity,
		[side === 'top' || side === 'bottom' ? 'y' : 'x']: mv.slide,
	}))}
>
	<div
		bind:this={shapeRef}
		class={cn('absolute bg-foreground', shape.bg)}
		style:left="{mv.left.get()}px"
		style:right="{mv.right.get()}px"
		style:top="{mv.top.get()}px"
		style:bottom="{mv.bottom.get()}px"
		{@attach drive(() => ({ left: mv.left, right: mv.right, top: mv.top, bottom: mv.bottom }))}
	></div>
	<div
		class={label}
		style:font-variation-settings={fontWeights.normal}
		{@attach drive(() => ({ x: mv.rideX, y: mv.rideY, opacity: mv.label }))}
	>
		{@render content()}
	</div>
	{#if previous != null}
		<div
			aria-hidden="true"
			class={cn(
				label,
				'pointer-events-none absolute left-1/2 top-1/2 w-max -translate-x-1/2 -translate-y-1/2',
			)}
			style:font-variation-settings={fontWeights.normal}
			{@attach drive(() => ({ x: mv.rideX, y: mv.rideY, opacity: mv.previous }))}
		>
			{@render previous()}
		</div>
	{/if}
</div>
