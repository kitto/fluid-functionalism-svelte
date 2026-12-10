<!-- Ported from mickadesign/fluid-functionalism registry/base/slider.tsx @ d26eb157 (CompactSlider, internal) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// CompactSlider — the compact-step design (formerly the only `Slider`).
	// ---------------------------------------------------------------------------

	// Pointer input is handled here, not by the primitive: a press snaps to the
	// step grid and springs the thumb there (spring.moderate), a drag re-snaps on
	// every move and sets the position directly, and release springs onto the
	// final quantized value. The primitive underneath handles focus, ARIA and
	// arrow keys only.
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { animate, motionValue, styleEffect, transformValue } from 'motion';
	import { Slider as SliderPrimitive } from '@mattpilott/base-ui-svelte/slider';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { motion, motionStyle, presence, type MotionProps } from '#lib/motion/index.js';
	import ValueDisplay from './value-display.svelte';
	import TooltipValue from './tooltip-value.svelte';
	import StepHoverValue from './step-hover-value.svelte';
	import {
		DOT_SIZE,
		STEP_GLIDE_MIN_GAP,
		THUMB_SIZE,
		THUMB_SIZE_REST,
		TRACK_BG_HEIGHT,
		TRACK_INSET,
		nearestStepIndex,
		pixelToValue,
		toRadixValue,
		valueToPixel,
		type SliderEngineProps,
		type SliderValue,
	} from './slider.js';

	let {
		value = $bindable(),
		onChange,
		min: minProp = 0,
		max: maxProp = 100,
		step = 1,
		steps,
		showSteps = false,
		showValue = true,
		valuePosition = 'left',
		formatValue = String,
		label,
		disabled = false,
		trackClassName,
		trackStyle,
		fillClassName,
		fillStyle,
		hideFill = false,
		thumbColor,
		thumbBorderColor,
		class: className,
		ref = $bindable(null),
		...props
	}: SliderEngineProps = $props();

	// Svelte: the new value is written to `value` (bindable), then `onChange` hears it.
	const change = (next: SliderValue) => {
		value = next;
		onChange?.(next);
	};

	const isRange = $derived(Array.isArray(value));
	const values = $derived(toRadixValue(value));
	const shape = useShape();
	// Sharp squares the whole control; rounded and pill keep the pill track.
	const sharp = $derived(shape.variant === 'sharp');

	// Non-uniform step mode: sorted, deduped list of allowed values. Keyed on
	// the joined string so inline array literals don't recompute every render.
	const stepsKey = $derived(steps ? steps.join(',') : '');
	const stepValues = $derived.by(() => {
		if (!stepsKey) return null;
		const parsed = Array.from(new Set(stepsKey.split(',').map(Number))).sort((a, b) => a - b);
		// A single entry can't span a track; fall back to min/max/step.
		return parsed.length > 1 ? parsed : null;
	});
	// With a list, min and max are its extremes and `step` is ignored.
	const min = $derived(stepValues ? stepValues[0] : minProp);
	const max = $derived(stepValues ? stepValues[stepValues.length - 1] : maxProp);

	// --- Refs ---
	let trackRef = $state<HTMLDivElement | null>(null);
	// Layout width, unaffected by ancestor CSS transforms.
	let trackWidth = 0;
	// True while a pointer drag owns the thumbs; the value-sync and resize
	// effects stand down so they never fight the pointer.
	let dragging = false;
	// The value the press or drag last emitted. Release settles on it, not on
	// motionX: a quick click lets go while the press spring is still in
	// flight, and settling on that midpoint would strand the thumb. Kept as a
	// value so a track resized mid-drag still lands on the emitted value.
	let dragTargetValue = 0;
	let activeDragThumb = 0;

	// --- State ---
	let isHovered = $state(false);
	let isPressed = $state(false);
	let editingIndex = $state<number | null>(null);
	// Track px: the preview bar's span, the snapped value, and that value's x
	// (the hover tooltip's anchor).
	let hoverPreview = $state<{
		left: number;
		width: number;
		snappedValue: number;
		cursorX: number;
		glide: boolean;
	} | null>(null);
	let focusedThumb = $state<number | null>(null);
	// Set 100ms into a hover; reset as soon as the hover ends.
	let hoverDelayDone = $state(false);

	// Show hover tooltip after 100ms delay
	// The preview bar appears on the first move; only the tooltip waits, so
	// sweeping the cursor across the slider doesn't flash it.
	$effect.pre(() => {
		if (!isHovered && untrack(() => hoverDelayDone)) hoverDelayDone = false;
	});
	$effect(() => {
		if (!isHovered) return;
		const id = setTimeout(() => (hoverDelayDone = true), 100);
		return () => clearTimeout(id);
	});
	const showHoverTooltip = $derived(isHovered && hoverDelayDone);

	// --- Motion values ---
	// Each thumb's left offset in layout px. Thumbs, fill, dot mask and
	// tooltips all derive from these, so every layer moves together mid-spring.
	const motionX0 = motionValue(0);
	const motionX1 = motionValue(0);

	// --- Derived motion values for fill ---
	// Transforms of the thumb positions, so the fill stays glued to the thumbs
	// through springs and drags. Single: pill start → thumb center. Range:
	// center → center. `- TRACK_INSET` converts to the inset pill's own px.
	// Svelte: the range and single transforms both exist; the fill's attachment picks one by
	// `isRange`, where upstream's transformer reads it.
	const fillLeftRange = transformValue(() => motionX0.get() + THUMB_SIZE / 2 - TRACK_INSET);
	const fillWidthSingle = transformValue(() => motionX0.get() + THUMB_SIZE / 2 - TRACK_INSET);
	const fillWidthRange = transformValue(() => motionX1.get() - motionX0.get());

	// --- Step dots mask (hides dots on filled side, like SliderComfortable pips) ---
	// A 2px transparent → black feather at each thumb center instead of a hard
	// clip, moving with the thumb's motion value. Range keeps dots outside the
	// thumbs and hides the ones between them.
	const stepDotsMaskSingle = transformValue(() => {
		const edge = motionX0.get() + THUMB_SIZE / 2;
		return `linear-gradient(to right, transparent ${edge}px, black ${edge + 2}px)`;
	});
	const stepDotsMaskRange = transformValue(() => {
		const left = motionX0.get() + THUMB_SIZE / 2;
		const right = motionX1.get() + THUMB_SIZE / 2;
		return `linear-gradient(to right, black ${left - 2}px, transparent ${left}px, transparent ${right}px, black ${right + 2}px)`;
	});

	// --- Hover preview computation ---
	// The bar previews what a click would change: it runs from the nearer
	// thumb's center (ties go to the first) to the snapped hover value.
	const computeHoverPreview = (cursorX: number, trackWidth: number) => {
		// cursorX and trackWidth are in layout space (offsetWidth-relative),
		// unaffected by ancestor CSS transforms. THUMB_SIZE / TRACK_INSET are
		// also layout-space, so the math below is consistent end-to-end.
		const usable = trackWidth - THUMB_SIZE;
		const rawPx = cursorX - THUMB_SIZE / 2;
		const clampedPx = Math.max(0, Math.min(usable, rawPx));
		const rawVal = usable > 0 ? (clampedPx / usable) * (max - min) + min : min;
		const snappedVal = stepValues
			? stepValues[nearestStepIndex(rawVal, stepValues)]
			: Math.max(min, Math.min(max, Math.round((rawVal - min) / step) * step + min));
		const snappedPercent = max === min ? 0 : (snappedVal - min) / (max - min);
		const snappedX = THUMB_SIZE / 2 + snappedPercent * usable;

		// Find nearest thumb center
		const c0 = motionX0.get() + THUMB_SIZE / 2;
		const c1 = motionX1.get() + THUMB_SIZE / 2;
		const nearestIdx = isRange ? (Math.abs(snappedX - c0) <= Math.abs(snappedX - c1) ? 0 : 1) : 0;
		const nearest = nearestIdx === 0 ? c0 : c1;

		// Extend hover bar to track edges at extremes so there's no gap
		const edgeX = snappedVal === min ? 0 : snappedVal === max ? trackWidth : snappedX;
		const left = Math.min(nearest, edgeX);
		const width = Math.abs(edgeX - nearest);
		// The average distance between steps, in px: the value bubble glides
		// only where that is at least STEP_GLIDE_MIN_GAP. An average, so a
		// list with one close pair still glides; only a track dense overall
		// keeps the following bubble.
		const gaps = stepValues ? stepValues.length - 1 : (max - min) / step;
		const gapPx = gaps > 0 ? usable / gaps : 0;
		// cursorX holds the snapped center, not the raw cursor, so the tooltip
		// sits over the step a click would land on.
		hoverPreview = {
			left,
			width,
			snappedValue: snappedVal,
			cursorX: snappedX,
			glide: gapPx >= STEP_GLIDE_MIN_GAP,
		};
	};

	// --- Initial sync (before paint) ---
	// Places the thumbs from the measured width with no animation. The track
	// stays at opacity 0 until `ready`, so the first frame never shows thumbs
	// parked at 0 sliding into place. Runs once: initialSyncDone turns the
	// re-runs its deps trigger into no-ops (later changes spring instead).
	let initialSyncDone = false;
	let ready = $state(false);
	$effect(() => {
		const el = trackRef;
		if (!el) return;
		untrack(() => {
			if (initialSyncDone) return;
			const w = el.offsetWidth;
			trackWidth = w;
			const px0 = valueToPixel(values[0], min, max, w);
			motionX0.set(px0);
			if (isRange && values[1] !== undefined) {
				const px1 = valueToPixel(values[1], min, max, w);
				motionX1.set(px1);
			}
			initialSyncDone = true;
			ready = true;
		});
	});

	// --- Track width measurement (resize only) ---
	// On resize the thumbs spring (spring.moderate) to their new pixel spots
	// instead of jumping; skipped mid-drag.
	$effect(() => {
		const el = trackRef;
		const range = isRange;
		if (!el) return;
		const ro = new ResizeObserver(([entry]) => {
			const w = entry.contentRect.width;
			trackWidth = w;
			if (!dragging && initialSyncDone) {
				// Svelte: the latest props, read untracked (upstream's refs).
				untrack(() => {
					const v = values;
					const px0 = valueToPixel(v[0], min, max, w);
					animate(motionX0, px0, spring.moderate);
					if (range && v[1] !== undefined) {
						const px1 = valueToPixel(v[1], min, max, w);
						animate(motionX1, px1, spring.moderate);
					}
				});
			}
		});
		ro.observe(el);
		return () => ro.disconnect();
	});

	// --- Sync motion values on value change (keyboard, programmatic) ---
	// Depend on a primitive key rather than the `values` array — its identity
	// changes every render (toRadixValue allocates), which would restart the
	// animation on unrelated re-renders (hover/tooltip state churn).
	// Keyboard and programmatic changes spring on spring.moderate. Skipped
	// mid-drag: the drag already placed the thumb, and springing toward the
	// emitted value would fight the pointer.
	const valuesKey = $derived(values.join(','));
	$effect(() => {
		void valuesKey;
		const lo = min;
		const hi = max;
		const range = isRange;
		untrack(() => {
			if (!initialSyncDone) return;
			if (dragging) return;
			const tw = trackWidth;
			if (tw <= 0) return;
			const v = values;
			const px0 = valueToPixel(v[0], lo, hi, tw);
			animate(motionX0, px0, spring.moderate);
			if (range && v[1] !== undefined) {
				const px1 = valueToPixel(v[1], lo, hi, tw);
				animate(motionX1, px1, spring.moderate);
			}
		});
	});

	// --- Range crossing prevention ---
	// Each thumb stops half a thumb (10px) short of the other, so the 16px
	// knobs may overlap a little but never swap sides.
	const clampForRange = (px: number, thumbIndex: number): number => {
		if (!isRange) return px;
		if (thumbIndex === 0) {
			return Math.min(px, motionX1.get() - THUMB_SIZE * 0.5);
		} else {
			return Math.max(px, motionX0.get() + THUMB_SIZE * 0.5);
		}
	};

	// --- Emit value change ---
	// Range mode replaces only the moving thumb's entry. Click-to-edit
	// commits come through here too.
	const emitChange = (thumbIndex: number, newValue: number) => {
		if (isRange) {
			const newValues: [number, number] = [...(values as [number, number])];
			newValues[thumbIndex] = newValue;
			change(newValues);
		} else {
			change(newValue);
		}
	};

	// --- Pointer handlers on track ---
	const handlePointerDown = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
		if (disabled) return;
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		e.preventDefault();
		// The 8px hit area sits inside the track and both carry these
		// handlers; stopping here keeps one press from running twice.
		e.stopPropagation();

		const trackEl = trackRef;
		if (!trackEl) return;
		const trackRect = trackEl.getBoundingClientRect();
		const layoutWidth = trackEl.offsetWidth;
		if (layoutWidth <= 0 || trackRect.width <= 0) return;
		// Normalize cursor to layout space so it matches motionX (which is
		// rendered as a CSS-pixel transform), even under ancestor CSS scale.
		const scale = trackRect.width / layoutWidth;
		const localX = (e.clientX - trackRect.left) / scale - THUMB_SIZE / 2;
		const clamped = Math.max(0, Math.min(layoutWidth - THUMB_SIZE, localX));

		// Determine which thumb to drag
		// The nearer thumb takes the press; a tie (stacked thumbs) goes to
		// the first.
		if (isRange) {
			const dist0 = Math.abs(clamped - motionX0.get());
			const dist1 = Math.abs(clamped - motionX1.get());
			activeDragThumb = dist0 <= dist1 ? 0 : 1;
		} else {
			activeDragThumb = 0;
		}

		dragging = true;
		isPressed = true;

		const motionX = activeDragThumb === 0 ? motionX0 : motionX1;

		// Snap to step grid immediately
		const snappedValue = pixelToValue(clamped, min, max, step, layoutWidth, stepValues);
		const snappedPx = valueToPixel(snappedValue, min, max, layoutWidth);

		// Clamp for range crossing
		const finalPx = clampForRange(snappedPx, activeDragThumb);
		// Spring-animate thumb to clicked position
		animate(motionX, finalPx, spring.moderate);

		// Update value
		// Derived from the clamped pixel, so the emitted value matches where
		// the range clamp actually left the thumb.
		const finalValue = pixelToValue(finalPx, min, max, step, layoutWidth, stepValues);
		dragTargetValue = finalValue;
		emitChange(activeDragThumb, finalValue);

		// Capture keeps the drag alive when the pointer leaves the track.
		e.currentTarget.setPointerCapture(e.pointerId);
	};

	const handlePointerMove = (e: PointerEvent) => {
		if (!dragging) return;
		e.stopPropagation();
		const trackEl = trackRef;
		if (!trackEl) return;
		const trackRect = trackEl.getBoundingClientRect();
		const layoutWidth = trackEl.offsetWidth;
		if (layoutWidth <= 0 || trackRect.width <= 0) return;
		const scale = trackRect.width / layoutWidth;
		const localX = (e.clientX - trackRect.left) / scale - THUMB_SIZE / 2;
		const clamped = Math.max(0, Math.min(layoutWidth - THUMB_SIZE, localX));

		const motionX = activeDragThumb === 0 ? motionX0 : motionX1;

		// Snap to step grid during drag
		// Set, not animated: the thumb steps along the grid under the cursor,
		// so fine steps read as a continuous drag and coarse ones visibly snap.
		const snappedValue = pixelToValue(clamped, min, max, step, layoutWidth, stepValues);
		const snappedPx = valueToPixel(snappedValue, min, max, layoutWidth);
		const finalPx = clampForRange(snappedPx, activeDragThumb);
		motionX.set(finalPx);

		const finalValue = pixelToValue(finalPx, min, max, step, layoutWidth, stepValues);
		dragTargetValue = finalValue;
		emitChange(activeDragThumb, finalValue);
	};

	const handlePointerUp = () => {
		if (!dragging) return;
		dragging = false;
		isPressed = false;
		hoverPreview = null;

		// Spring settle onto the last emitted value, at the current track width.
		// This also catches a thumb the range clamp left between steps.
		// Clearing the preview above keeps the stale pre-drag bar from fading
		// back in.
		const tw = trackWidth;
		const motionX = activeDragThumb === 0 ? motionX0 : motionX1;
		const snappedPx = valueToPixel(dragTargetValue, min, max, tw);
		animate(motionX, snappedPx, spring.moderate);
	};

	// --- Base UI keyboard handler ---
	// In steps mode the primitive runs on indices (0..len-1, step 1) so arrow
	// keys walk the list; map indices back to actual values on the way out.
	// Ignored while a pointer drag owns the value.
	const handleRadixChange = (newValues: number[]) => {
		if (dragging) return;
		const mapped = stepValues ? newValues.map((i) => stepValues[Math.round(i)]) : newValues;
		if (isRange) {
			change(mapped as [number, number]);
		} else {
			change(mapped[0]);
		}
	};

	// --- Click-to-edit handlers ---
	const handleStartEdit = (index: number) => {
		editingIndex = index;
	};

	const handleCommitEdit = (index: number, v: number) => {
		emitChange(index, v);
		editingIndex = null;
	};

	const handleCancelEdit = () => {
		editingIndex = null;
	};

	// --- Step dots ---
	// One dot per list entry or grid step, as a fraction of thumb travel. The
	// render applies the same THUMB_SIZE / 2 inset as valueToPixel, so every
	// dot sits exactly under a thumb center.
	const stepDots = $derived(
		showSteps
			? stepValues
				? stepValues.map((v) => ({
						value: v,
						percent: max === min ? 0 : (v - min) / (max - min),
					}))
				: Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => {
						const v = min + i * step;
						const percent = (v - min) / (max - min);
						return { value: v, percent };
					})
			: [],
	);

	// --- Interaction state for tooltip ---
	// Also drives the value label's normal → semibold weight shift.
	const isInteracting = $derived(isHovered || isPressed);

	// --- Per-thumb accessible names ---
	// aria-label on Root lands on a role-less div and never reaches the
	// thumb's input, so each Thumb gets its own label.
	const thumbAriaLabel = (index: number): string | undefined => {
		if (!isRange) return label;
		if (!label) return index === 0 ? 'Minimum' : 'Maximum';
		return index === 0 ? `${label} minimum` : `${label} maximum`;
	};

	// Svelte: motion values reach the DOM through `styleEffect`, written once first so the
	// server-rendered and first frames already hold them.
	const thumbX =
		(index: number): Attachment<HTMLElement> =>
		(node) => {
			const x = index === 0 ? motionX0 : motionX1;
			node.style.transform = `translateX(${x.get()}px)`;
			return styleEffect(node, { x });
		};
	const fillAttach: Attachment<HTMLElement> = (node) => {
		const width = isRange ? fillWidthRange : fillWidthSingle;
		node.style.width = `${width.get()}px`;
		if (!isRange) return styleEffect(node, { width });
		node.style.left = `${fillLeftRange.get()}px`;
		return styleEffect(node, { left: fillLeftRange, width });
	};
	const dotsMask: Attachment<HTMLElement> = (node) => {
		const mask = isRange ? stepDotsMaskRange : stepDotsMaskSingle;
		node.style.maskImage = mask.get();
		node.style.webkitMaskImage = mask.get();
		return styleEffect(node, { maskImage: mask, WebkitMaskImage: mask });
	};
	const onThumbFocus = (index: number) => (e: FocusEvent) => {
		if ((e.currentTarget as HTMLElement).matches(':focus-visible')) focusedThumb = index;
	};
	const onThumbBlur = (index: number) => () => {
		if (focusedThumb === index) focusedThumb = null;
	};
	const hoverLineMotion = (): MotionProps => ({
		initial: false,
		animate: { opacity: hoverPreview && !isPressed ? 1 : 0 },
		transition: { opacity: { duration: 0.15 } },
	});
</script>

<!-- --- Value display component ---
     Not rendered in tooltip mode, where the thumb bubbles carry the value. -->
{#snippet valueDisplay()}
	{#if showValue && valuePosition !== 'tooltip'}
		<ValueDisplay
			{values}
			{editingIndex}
			onStartEdit={handleStartEdit}
			onCommitEdit={handleCommitEdit}
			onCancelEdit={handleCancelEdit}
			{min}
			{max}
			{step}
			{stepValues}
			{formatValue}
			{label}
			{isRange}
			{isInteracting}
		/>
	{/if}
{/snippet}

<!-- --- Render visual thumb (not the Base UI thumb, purely visual) ---
     pointer-events-none lets presses fall through to the track handlers. A
     20px box centered on the track, holding the 16px knob. -->
{#snippet renderVisualThumb(index: number)}
	{@const focusRingMotion = (): MotionProps => ({
		initial: false,
		animate: {
			opacity: focusedThumb === index ? 1 : 0,
			width: THUMB_SIZE + 4,
			height: THUMB_SIZE + 4,
		},
		transition: spring.fast,
	})}
	<span
		class="flex items-center justify-center pointer-events-none"
		style:width="{THUMB_SIZE}px"
		style:height="{THUMB_SIZE}px"
		style:margin-top="{-THUMB_SIZE / 2}px"
		style:position="absolute"
		style:top="50%"
		style:left="0px"
		style:z-index="10"
		{@attach thumbX(index)}
	>
		<!-- Svelte: upstream animates the knob to a fixed 16px with initial={false}, so it is
		     drawn at 16px. -->
		<span
			class={cn('block', sharp ? 'rounded-none' : 'rounded-full')}
			style:width="{THUMB_SIZE_REST}px"
			style:height="{THUMB_SIZE_REST}px"
			style:background-color={thumbColor ?? 'white'}
			style:box-shadow="0 1px 2px rgba(0,0,0,0.1)"
			style:border={thumbBorderColor ? `1px solid ${thumbBorderColor}` : undefined}
		></span>
		<!-- Focus ring -->
		<!-- 24px, 4px outside the knob. focusedThumb is set only when the
		     hidden thumb matches :focus-visible, so a pointer press never
		     shows it. -->
		<span
			class={cn(
				'absolute border border-[color:var(--focus-ring,#6B97FF)] pointer-events-none',
				sharp ? 'rounded-none' : 'rounded-full',
			)}
			style={motionStyle(focusRingMotion)}
			{@attach motion(focusRingMotion)}
		></span>
	</span>
{/snippet}

<div
	bind:this={ref}
	class={cn(
		// touch-none: a touch drag moves the thumb instead of scrolling.
		'flex flex-col gap-0 w-full select-none touch-none overflow-visible',
		valuePosition === 'left' || valuePosition === 'right'
			? 'flex-row items-center gap-2 mb-2'
			: 'flex-col',
		disabled && 'opacity-50 pointer-events-none',
		className,
	)}
	{...props}
>
	<!-- Top / Left value -->
	{#if valuePosition === 'top' || valuePosition === 'left'}
		{@render valueDisplay()}
	{/if}

	<!-- Track area -->
	<!-- Tooltip mode adds 16px of top padding so the bubble above the
	     thumb has room. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="relative flex-1 overflow-visible"
		style:height="{valuePosition === 'left' || valuePosition === 'right'
			? THUMB_SIZE + 16
			: THUMB_SIZE + (valuePosition === 'tooltip' ? 16 : 0)}px"
		style:padding-top="{valuePosition === 'tooltip' ? 16 : 0}px"
		// Hover is the mouse's alone: a touch has none, and the mouse
		// events a browser sends after a tap would leave the hover bar
		// behind with nothing to clear it.
		onpointerenter={(e) => {
			if (e.pointerType === 'mouse') isHovered = true;
		}}
		onpointerleave={() => {
			isHovered = false;
			hoverPreview = null;
		}}
		onpointermove={(e) => {
			if (e.pointerType !== 'mouse' || dragging) return;
			const trackEl = trackRef;
			if (!trackEl) return;
			const trackRect = trackEl.getBoundingClientRect();
			const layoutWidth = trackEl.offsetWidth;
			if (layoutWidth <= 0 || trackRect.width <= 0) return;
			// Normalize to layout space so the formula's THUMB_SIZE / TRACK_INSET
			// constants (layout px) match the cursor's coordinate space, even
			// when an ancestor applies a CSS scale transform.
			const scale = trackRect.width / layoutWidth;
			const layoutX = (e.clientX - trackRect.left) / scale;
			const clamped = Math.max(0, Math.min(layoutWidth, layoutX));
			computeHoverPreview(clamped, layoutWidth);
		}}
	>
		<!-- Tooltip values -->
		<!-- Shown while hovered or pressed, one bubble per thumb. -->
		{#if showValue && valuePosition === 'tooltip'}
			{#if isInteracting}
				<TooltipValue value={values[0]} {formatValue} motionX={motionX0} />
			{/if}
			{#if isInteracting && isRange && values[1] !== undefined}
				<TooltipValue value={values[1]} {formatValue} motionX={motionX1} />
			{/if}
		{/if}

		<!-- Base UI Slider — invisible, provides ARIA + keyboard nav -->
		<!-- With a `steps` list it runs on indices (0..n-1, step 1), so arrow
		     keys walk the list. aria-valuenow is then an index, so each
		     thumb also announces the formatted value as aria-valuetext. -->
		<SliderPrimitive.Root
			value={stepValues ? values.map((v) => nearestStepIndex(v, stepValues)) : values}
			onValueChange={(v) => handleRadixChange(v as number[])}
			min={stepValues ? 0 : min}
			max={stepValues ? stepValues.length - 1 : max}
			step={stepValues ? 1 : step}
			{disabled}
			class="absolute inset-0 opacity-0 pointer-events-none"
			style="height: {THUMB_SIZE}px;"
		>
			<SliderPrimitive.Control class="w-full h-full">
				<SliderPrimitive.Track class="w-full h-full">
					<SliderPrimitive.Indicator />
				</SliderPrimitive.Track>
				<SliderPrimitive.Thumb
					index={0}
					aria-label={thumbAriaLabel(0)}
					getAriaValueText={stepValues ? () => formatValue(values[0]) : undefined}
					class="block outline-none"
					style="width: {THUMB_SIZE}px; height: {THUMB_SIZE}px;"
					onfocus={onThumbFocus(0)}
					onblur={onThumbBlur(0)}
				/>
				{#if isRange}
					<SliderPrimitive.Thumb
						index={1}
						aria-label={thumbAriaLabel(1)}
						getAriaValueText={stepValues ? () => formatValue(values[1]) : undefined}
						class="block outline-none"
						style="width: {THUMB_SIZE}px; height: {THUMB_SIZE}px;"
						onfocus={onThumbFocus(1)}
						onblur={onThumbBlur(1)}
					/>
				{/if}
			</SliderPrimitive.Control>
		</SliderPrimitive.Root>

		<!-- Visual track with pointer handlers -->
		<!-- py-2 adds 8px above and below the 20px thumb row, so the press
		     target is 36px tall. -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			bind:this={trackRef}
			class="relative w-full cursor-ew-resize py-2"
			style:height="{THUMB_SIZE + 16}px"
			style:opacity={ready ? 1 : 0}
			onpointerdown={handlePointerDown}
			onpointermove={handlePointerMove}
			onpointerup={handlePointerUp}
			onpointercancel={handlePointerUp}
		>
			<!-- Extended hit area — 8px beyond each edge -->
			<!-- Presses out there clamp to min or max, so the ends are easy to
			     hit. -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="absolute cursor-ew-resize"
				style="left: -8px; right: -8px; top: 0px; bottom: 0px;"
				onpointerdown={handlePointerDown}
				onpointermove={handlePointerMove}
				onpointerup={handlePointerUp}
				onpointercancel={handlePointerUp}
			></div>
			<!-- Hover value tooltip -->
			<!-- Waits out the 100ms delay, hides while pressed, and gives way
			     in tooltip mode, where each thumb carries its own bubble.
			     Between steps far enough apart it glides from one to the next. -->
			{#if valuePosition !== 'tooltip'}
				<StepHoverValue
					open={!!hoverPreview?.glide && showHoverTooltip && !isPressed}
					step={hoverPreview?.glide
						? { value: hoverPreview.snappedValue, x: hoverPreview.cursorX }
						: null}
					inset={4}
					{formatValue}
				/>
			{/if}
			{#if hoverPreview && showHoverTooltip && !isPressed && valuePosition !== 'tooltip' && !hoverPreview.glide}
				<div
					class="absolute -translate-x-1/2 pointer-events-none z-20"
					style:left="{hoverPreview.cursorX}px"
					style:top="-20px"
					{@attach motion(() => ({
						initial: { opacity: 0, y: 4 },
						animate: { opacity: 1, y: 0 },
						transition: spring.fast,
					}))}
					out:presence={{ exit: { opacity: 0, y: 4, transition: spring.fast.exit } }}
				>
					<span
						class={cn(
							'text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)] text-background tabular-nums whitespace-nowrap bg-foreground px-2 py-1',
							shape.bg,
						)}
						style:font-variation-settings={fontWeights.normal}
					>
						{formatValue(hoverPreview.snappedValue)}
					</span>
				</div>
			{/if}

			<!-- Track background -->
			<!-- overflow-hidden clips the fill and hover bar to the pill, so
			     they inherit its rounded ends. top: py-2's 8px plus 1px to
			     center the 18px pill on the 20px thumb row. -->
			<!-- Svelte: upstream animates height and top to constants with initial={false}, so
			     they are drawn as they land. -->
			<div
				class={cn(
					'absolute border border-border overflow-hidden',
					sharp ? 'rounded-none' : 'rounded-full',
					trackClassName,
				)}
				style="height: {TRACK_BG_HEIGHT}px; top: {8 +
					(THUMB_SIZE - TRACK_BG_HEIGHT) /
						2}px; left: {TRACK_INSET}px; right: {TRACK_INSET}px; background-color: transparent; {trackStyle ??
					''}"
			>
				<!-- Filled range -->
				{#if !hideFill}
					<div
						class={cn('absolute h-full bg-selected/50 dark:bg-accent/40', fillClassName)}
						style="left: 0px; {fillStyle ?? ''}"
						{@attach fillAttach}
					></div>
				{/if}

				<!-- Hover preview -->
				<!-- 40% accent, fading over 0.15s and hidden while pressed. The
				     thumb end hides under the knob; the leading end is rounded
				     (at min, by the pill's clip). Track px minus TRACK_INSET, as
				     this lives in the pill. -->
				<div
					class="absolute h-full pointer-events-none z-[2]"
					style={motionStyle(hoverLineMotion)}
					{@attach motion(hoverLineMotion)}
					style:left="{hoverPreview ? hoverPreview.left - TRACK_INSET : 0}px"
					style:width="{hoverPreview ? hoverPreview.width : 0}px"
					style:border-radius={sharp
						? '0px'
						: hoverPreview && hoverPreview.cursorX > hoverPreview.left
							? '0 9999px 9999px 0'
							: '9999px 0 0 9999px'}
					style:background-color="color-mix(in srgb, var(--color-accent) 40%, transparent)"
				></div>
			</div>

			<!-- Step dots — masked so filled side is hidden -->
			<!-- Muted at 30% and grown 1.25x on hover (spring.moderate). -->
			{#if stepDots.length > 0}
				<div
					class="absolute left-0 right-0 pointer-events-none"
					style:top="{8 + (THUMB_SIZE - TRACK_BG_HEIGHT) / 2}px"
					style:height="{TRACK_BG_HEIGHT}px"
					{@attach dotsMask}
				>
					{#each stepDots as { value: v, percent } (v)}
						{@const stepDotMotion = (): MotionProps => ({
							initial: false,
							animate: {
								width: isHovered ? DOT_SIZE * 1.25 : DOT_SIZE,
								height: isHovered ? DOT_SIZE * 1.25 : DOT_SIZE,
							},
							transition: spring.moderate,
						})}
						<div
							class="absolute pointer-events-none flex items-center justify-center"
							style:left="calc({THUMB_SIZE / 2}px + {percent} * (100% - {THUMB_SIZE}px))"
							style:top="50%"
							style:width="0px"
							style:height="0px"
						>
							<div
								class="rounded-full flex-shrink-0"
								style={motionStyle(stepDotMotion)}
								{@attach motion(stepDotMotion)}
								style:background-color="var(--muted-foreground)"
								style:opacity="0.3"
							></div>
						</div>
					{/each}
				</div>
			{/if}

			<!-- Visual thumbs -->
			{@render renderVisualThumb(0)}
			{#if isRange}
				{@render renderVisualThumb(1)}
			{/if}
		</div>
	</div>

	<!-- Bottom / Right value -->
	{#if valuePosition === 'bottom' || valuePosition === 'right'}
		{@render valueDisplay()}
	{/if}
</div>
