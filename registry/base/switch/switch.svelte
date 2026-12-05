<!-- Ported from mickadesign/fluid-functionalism registry/base/switch.tsx @ 033f95e7 (Switch) -->
<script lang="ts" module>
	// Track/thumb geometry per ladder step. The hover pill-extend is the same 2px
	// at both steps; only the press extend/squash scales down with the thumb, so the
	// compact switch keeps the same feel.
	const METRICS = {
		default: {
			trackWidth: 34,
			trackHeight: 20,
			thumbSize: 16,
			pillExtend: 2,
			pressExtend: 4,
			pressShrink: 4,
		},
		compact: {
			trackWidth: 28,
			trackHeight: 16,
			thumbSize: 12,
			pillExtend: 2,
			pressExtend: 3,
			pressShrink: 3,
		},
	} as const;

	// 2px between a resting thumb and every track edge: each track is its thumb
	// plus 4 (20 = 16 + 4, 16 = 12 + 4), so the thumb sits centered.
	const THUMB_OFFSET = 2;
	// Pointer travel (px) before a press turns into a drag. Under it the
	// gesture stays a click, so a tap that wobbles a pixel still toggles.
	const DRAG_DEAD_ZONE = 2;
</script>

<script lang="ts">
	// ---------------------------------------------------------------------------
	// Switch is a whole labeled row: a click anywhere on it toggles, and the thumb
	// can be dragged across the track. The thumb's x lives in a motion value that
	// the pointer writes directly during a drag and that springs to its resting
	// spot otherwise. Hover stretches the thumb into a pill; press stretches it
	// further and squashes it. `checked` is always owned by the parent: the
	// switch never flips itself, it only calls onToggle.
	// ---------------------------------------------------------------------------
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { animate, motionValue, styleEffect } from 'motion';
	import { Switch as SwitchPrimitive } from '@mattpilott/base-ui-svelte/switch';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import type { SwitchProps } from './switch.js';

	let {
		label,
		checked,
		onToggle,
		disabled = false,
		thumbTransition,
		size,
		class: className,
		ref = $bindable(null),
		...rest
	}: SwitchProps = $props();

	const labelId = $props.id();
	let hasMounted = false;
	let hovered = $state(false);
	let pressed = $state(false);
	const sizeClasses = useSize(() => size);
	// Sharp squares the track and thumb; rounded and pill keep the pill.
	const shape = useShape();
	const sharp = $derived(shape.variant === 'sharp');
	const m = $derived(METRICS[sizeClasses.variant]);
	const thumbTravel = $derived(m.trackWidth - m.thumbSize - THUMB_OFFSET * 2);

	// Drag refs (not state to avoid re-renders during drag)
	let dragging = false;
	// didDrag outlives the pointerup by one frame so the click fired by
	// the same release can be swallowed.
	let didDrag = false;
	// Non-null only while a press is in progress; move, up and cancel
	// ignore events without it.
	let pointerStart: { clientX: number; originX: number } | null = null;

	// The thumb's x is a motion value, not state: a drag writes it on every
	// pointermove without re-rendering, and springs pick up from wherever it
	// was left. It starts at the resting spot for `checked`, so a switch that
	// mounts on doesn't slide across.
	const motionX = motionValue(untrack(() => (checked ? THUMB_OFFSET + thumbTravel : THUMB_OFFSET)));

	$effect(() => {
		hasMounted = true;
	});

	// Thumb shape. Press wins over hover: +pillExtend wide on hover, +pressExtend wide
	// and pressShrink shorter on press, with y moved down by half the
	// shrink so the thumb squashes toward its own center line.
	const thumbWidth = $derived(
		pressed ? m.thumbSize + m.pressExtend : hovered ? m.thumbSize + m.pillExtend : m.thumbSize,
	);
	const thumbHeight = $derived(pressed ? m.thumbSize - m.pressShrink : m.thumbSize);
	const thumbY = $derived(pressed ? THUMB_OFFSET + m.pressShrink / 2 : THUMB_OFFSET);
	// When checked, the extra width grows leftward (x backs off by extraWidth),
	// so the outer edge stays pinned 2px from the track end instead of
	// poking past it.
	const extraWidth = $derived(thumbWidth - m.thumbSize);
	const thumbX = $derived(checked ? THUMB_OFFSET + thumbTravel - extraWidth : THUMB_OFFSET);

	// Sync motionX when thumbX changes (hover, press, checked). Mid-drag the
	// pointer owns x, so this stands down; otherwise x springs on
	// thumbTransition, or spring.moderate by default.
	$effect(() => {
		const target = thumbX;
		const transition = thumbTransition;
		untrack(() => {
			if (dragging) return;
			if (!hasMounted) {
				motionX.set(target);
			} else {
				animate(motionX, target, transition ?? spring.moderate);
			}
		});
	});

	// Svelte: upstream's thumb is a `motion.span` whose `animate` is `{ y, width, height }` with
	// `initial={false}`. Here each is a motion value: set on the first render, then animated on
	// the thumb's transition whenever its target changes, as motion/react does for a changed key.
	const motionY = motionValue(untrack(() => thumbY));
	const motionWidth = motionValue(untrack(() => thumbWidth));
	const motionHeight = motionValue(untrack(() => thumbHeight));
	let shapeTargets: number[] | null = null;
	$effect(() => {
		const values = [motionY, motionWidth, motionHeight];
		const targets = [thumbY, thumbWidth, thumbHeight];
		const transition = thumbTransition;
		untrack(() => {
			// Duration 0 on the first render (initial={false} already skips the
			// entrance), then shape changes ride the same spring as x.
			values.forEach((value, i) => {
				if (!shapeTargets) value.set(targets[i]);
				else if (shapeTargets[i] !== targets[i])
					animate(value, targets[i], transition ?? spring.moderate);
			});
			shapeTargets = targets;
		});
	});

	// Pinned to the top-left and placed only by the x and y transforms;
	// width and height carry the hover and press shapes.
	// Svelte: the resting geometry goes into the markup, as Motion renders it on the server, so
	// the thumb is never drawn unsized before the attachment runs.
	const initialThumbStyle = `width: ${motionWidth.get()}px; height: ${motionHeight.get()}px; transform: translateX(${motionX.get()}px) translateY(${motionY.get()}px);`;
	const thumbStyle: Attachment<HTMLElement> = (node) => {
		// Svelte: written once before Motion's first frame, so the thumb is never drawn unsized.
		node.style.width = `${motionWidth.get()}px`;
		node.style.height = `${motionHeight.get()}px`;
		node.style.transform = `translateX(${motionX.get()}px) translateY(${motionY.get()}px)`;
		return styleEffect(node, {
			x: motionX,
			y: motionY,
			width: motionWidth,
			height: motionHeight,
		});
	};

	// --- Pointer handlers ---

	function handlePointerDown(e: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (disabled) return;
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		pressed = true;
		dragging = false;
		didDrag = false;
		pointerStart = {
			clientX: e.clientX,
			// Start from where the thumb is now (even mid-spring), so the
			// first drag frame doesn't jump.
			originX: motionX.get(),
		};
		// Capture keeps move and up events on the row after the pointer
		// leaves it, so a drag can overshoot the track and still release.
		e.currentTarget.setPointerCapture(e.pointerId);
	}

	function handlePointerMove(e: PointerEvent) {
		if (!pointerStart) return;
		const delta = e.clientX - pointerStart.clientX;

		// Under the 2px dead zone this is still a click; past it, the thumb
		// follows the pointer 1:1.
		if (!dragging) {
			if (Math.abs(delta) < DRAG_DEAD_ZONE) return;
			dragging = true;
		}

		// Clamp with the pressed width (the thumb stays stretched for the
		// whole drag), so it never pokes past either end of the track.
		const dragMin = THUMB_OFFSET;
		const pressedThumbWidth = m.thumbSize + m.pressExtend;
		const dragMax = m.trackWidth - THUMB_OFFSET - pressedThumbWidth;
		const rawX = pointerStart.originX + delta;
		motionX.set(Math.max(dragMin, Math.min(dragMax, rawX)));
	}

	function handlePointerUp() {
		if (!pointerStart) return;
		pressed = false;

		if (dragging) {
			// The release that ends a drag still fires a click; the row's
			// onClick and the primitive's onCheckedChange both check didDrag,
			// so a drag never toggles twice.
			didDrag = true;
			dragging = false;

			const currentX = motionX.get();
			const dragMin = THUMB_OFFSET;
			const pressedThumbWidth = m.thumbSize + m.pressExtend;
			const dragMax = m.trackWidth - THUMB_OFFSET - pressedThumbWidth;
			const midpoint = (dragMin + dragMax) / 2;

			// Past the midpoint of the drag range means on, short of it means
			// off, whichever side the drag started from.
			const shouldBeOn = currentX > midpoint;

			// A side change toggles, and the parent's new `checked` moves
			// thumbX, so the sync effect springs on from where the drag let go.
			// On the same side thumbX may not change at all, so spring home here.
			if (shouldBeOn !== checked) {
				onToggle();
			} else {
				// Snap back to current resting position (un-pressed)
				const snapTarget = checked ? THUMB_OFFSET + thumbTravel : THUMB_OFFSET;
				animate(motionX, snapTarget, thumbTransition ?? spring.moderate);
			}

			requestAnimationFrame(() => {
				didDrag = false;
			});
		}

		pointerStart = null;
	}

	function handlePointerCancel() {
		if (!pointerStart) return;
		pressed = false;

		if (dragging) {
			dragging = false;
			// Gesture cancelled by the system: snap back without toggling
			const snapTarget = checked ? THUMB_OFFSET + thumbTravel : THUMB_OFFSET;
			animate(motionX, snapTarget, thumbTransition ?? spring.moderate);
		}

		pointerStart = null;
	}

	// On: the accent (--fluid-accent, #6B97FF without the token),
	// mixing in 8% black on hover. Off: --accent, mixing in 10% of the
	// overlay color on hover (darker in light mode, lighter in dark),
	// crossfaded by transition-colors over 80ms.
	const trackBackground = $derived(
		checked
			? hovered
				? 'color-mix(in oklab, var(--fluid-accent, #6B97FF), black 8%)'
				: 'var(--fluid-accent, #6B97FF)'
			: hovered
				? 'color-mix(in oklab, var(--accent), rgb(var(--overlay)) 10%)'
				: 'var(--accent)',
	);
</script>

<!--
	The whole row is the pointer target. touch-none stops the browser
	from claiming a horizontal drag as a scroll (which would cancel
	it); select-none keeps a drag from selecting the label.
	Hover is mouse-only: a finger has no hover, so on touch the thumb
	only ever takes the press shape.
	A click anywhere on the row, label included, toggles, unless it is
	the click that ends a drag.
-->
<div
	bind:this={ref}
	class={cn(
		'relative z-10 flex items-center cursor-pointer select-none touch-none',
		sizeClasses.gap,
		sizeClasses.px,
		sizeClasses.variant === 'compact' ? 'py-1' : 'py-2',
		disabled && 'opacity-50 pointer-events-none',
		className,
	)}
	onpointerenter={(e) => {
		if (e.pointerType === 'mouse') hovered = true;
	}}
	onpointerleave={() => (hovered = false)}
	onpointerdown={handlePointerDown}
	onpointermove={handlePointerMove}
	onpointerup={handlePointerUp}
	onpointercancel={handlePointerCancel}
	onclick={() => {
		if (disabled || didDrag) return;
		onToggle();
	}}
	{...rest}
>
	<!-- Switch -->
	<!--
		Base UI passes (checked, eventDetails); narrow to () => void for our onToggle.
		Svelte: the primitive's `checked` is bindable, so it would also write the new value back;
		cancelling the change leaves `checked` to the parent, as upstream's controlled root does.
		The primitive toggles through onCheckedChange; stopping the click
		here keeps the row's onClick from toggling a second time.
		Only on :focus-visible, so a click leaves no ring. The 2px
		offset is filled with the background to part it from the track.
	-->
	<SwitchPrimitive.Root
		{checked}
		aria-labelledby={labelId}
		onCheckedChange={(_checked, eventDetails) => {
			eventDetails.cancel();
			if (didDrag) return;
			onToggle();
		}}
		{disabled}
		tabindex={0}
		class={cn(
			'relative shrink-0 outline-none cursor-pointer',
			sharp ? 'rounded-none' : 'rounded-full',
			'transition-colors duration-80',
			'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] focus-visible:ring-offset-2 focus-visible:ring-offset-background',
		)}
		style="width: {m.trackWidth}px; height: {m.trackHeight}px; background-color: {trackBackground};"
		onclick={(e: MouseEvent) => e.stopPropagation()}
	>
		<!--
			Svelte: Base UI's thumb, drawn by the primitive, carries the motion values through an
			attachment; motion/react's claim on onDrag* and onAnimation* has no counterpart here.
		-->
		<SwitchPrimitive.Thumb
			class={cn(
				'absolute top-0 left-0 block bg-white shadow-sm',
				sharp ? 'rounded-none' : 'rounded-full',
			)}
			style={initialThumbStyle}
			{@attach thumbStyle}
		/>
	</SwitchPrimitive.Root>

	<!-- Label -->
	<!--
		text-box trim recenters the letterforms against the track; the
		track is taller than the label, so layout doesn't change.
		Brightens when on (muted → foreground over 80ms), so
		on/off reads in the label as well as the track color.
	-->
	<span
		id={labelId}
		class={cn(
			'[text-box:trim-both_cap_alphabetic] transition-[color] duration-80',
			sizeClasses.text,
			checked ? 'text-foreground' : 'text-muted-foreground',
		)}
	>
		{label}
	</span>
</div>
