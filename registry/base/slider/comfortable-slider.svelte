<!-- Ported from mickadesign/fluid-functionalism registry/base/slider.tsx @ d26eb157 (ComfortableSlider) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// ComfortableSlider — the default-step design (pips / scrubber layouts).
	// ---------------------------------------------------------------------------

	// A 32px bordered row with the label at the start and the value at the end.
	// "pips" draws a dot per step and springs the fill on every snap; "scrubber"
	// fills continuously, glued to the cursor. Both mark the value with a 2px
	// handle line, and label and value go muted → foreground on spring.fast while
	// hovered or focused.
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { animate, motionValue, styleEffect, transformValue, type MotionValue } from 'motion';
	import { Slider as SliderPrimitive } from '@mattpilott/base-ui-svelte/slider';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import {
		motion,
		inlineStyle,
		motionStyle,
		presence,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { PIP_SIZE, STEP_GLIDE_MIN_GAP, type SliderComfortableProps } from './slider.js';
	import StepHoverValue from './step-hover-value.svelte';

	let {
		value = $bindable(),
		onChange,
		min = 0,
		max = 100,
		step = 1,
		variant = 'pips',
		label,
		formatValue = String,
		disabled = false,
		class: className,
		ref = $bindable(null),
		...props
	}: SliderComfortableProps = $props();

	// Svelte: the new value is written to `value` (bindable), then `onChange` hears it.
	const change = (next: number) => {
		value = next;
		onChange?.(next);
	};

	// The value slot's reserved width, in ch: the longer of the scale's two
	// ends, since a negative min prints a minus sign max doesn't have.
	const valueCh = $derived(
		Math.max(String(formatValue(min)).length, String(formatValue(max)).length),
	);
	// Row presses and the scrubber's handle strip track their drags apart.
	let dragging = false;
	let handleDragging = false;
	let isHovered = $state(false);
	let isPressed = $state(false);
	let isFocused = $state(false);
	let hoverPreview = $state<{
		left: number;
		width: number;
		snappedValue: number;
		cursorX: number;
		glide: boolean;
	} | null>(null);
	// Set 100ms into a hover; reset as soon as the hover ends.
	let hoverDelayDone = $state(false);
	const shape = useShape();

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

	// The forwarded ref and rest props land on the bordered row, not the outer
	// wrapper; `ref` keeps the local handle for measuring.

	const pipSteps = $derived(
		Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step),
	);
	const pipCount = $derived(pipSteps.length);

	// Fill motion value
	const fillPercent = motionValue(
		untrack(() => (max === min ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min))))),
	);
	// Small offset when value is at min so the handle line stays visible
	// 8px for pips, 17px for scrubber, eased in and out on spring.fast as the
	// value lands on or leaves min.
	const zeroTarget = $derived(variant === 'pips' ? 8 : 17);
	const zeroOffset = motionValue(untrack(() => (value === min ? zeroTarget : 0)));

	const fillWidthStyle = transformValue(() => `${fillPercent.get() * 100}%`);
	// Scrubber handle strip: 8px wide, ending at the fill edge (plus
	// zeroOffset at min).
	const handleLeftStyle = transformValue(
		() => `calc(${fillPercent.get() * 100}% - 8px + ${zeroOffset.get()}px)`,
	);
	// Scrubber line: 9px behind the fill edge, which at min would put it past
	// the row's left edge; zeroOffset (17px) brings it back to 8px.
	const handleLineLeftStyle = transformValue(
		() => `calc(${fillPercent.get() * 100}% - 9px + ${zeroOffset.get()}px)`,
	);
	// Pips fill: its edge runs from 20px at p = 0 to the full width at p = 1,
	// a few px past the active pip, so the mask hides that pip and the handle
	// line stands in for it. At min, zeroOffset × 2.5 (20px) cancels the 20px
	// base and the fill empties.
	const pipsFillWidthStyle = transformValue(() => {
		const p = fillPercent.get();
		return `calc(${p * 100}% + ${20 - 20 * p - zeroOffset.get() * 2.5}px)`;
	});
	// Pips line: centered 12px in from each edge at the extremes (the pips
	// row's px-3 inset), so it stays visible at min without zeroOffset.
	const pipsHandleLineLeftStyle = transformValue(() => {
		const p = fillPercent.get();
		return `calc(${p * 100}% + ${11 - 24 * p}px)`;
	});
	// Hides pips under the fill with a 2px feather, tracking the fill edge.
	const pipsMaskStyle = transformValue(() => {
		const p = fillPercent.get();
		const offset = 20 - 20 * p - zeroOffset.get() * 2.5;
		return `linear-gradient(to right, transparent calc(${p * 100}% + ${offset}px), black calc(${p * 100}% + ${offset + 2}px))`;
	});

	// --- Hover preview computation ---
	const computeHoverPreview = (clientX: number) => {
		const el = ref;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		// Use clientWidth (padding box) — CSS % and absolute left/width are relative to it
		const w = el.clientWidth;
		if (w <= 0 || rect.width <= 0) return;
		// Normalize cursor to layout space so it matches `w` (layout, padding
		// box). offsetWidth is the layout border-box; the difference vs `w` is
		// the horizontal border contribution split across both sides.
		const scale = rect.width / el.offsetWidth;
		const borderLeftLayout = (el.offsetWidth - w) / 2;
		const visualX = clientX - rect.left;
		const layoutX = visualX / scale - borderLeftLayout;
		const clamped = Math.max(0, Math.min(w, layoutX));

		// Snap to nearest step value
		let snappedVal: number;
		if (variant === 'pips') {
			if (pipCount <= 1) return;
			const index = Math.max(0, Math.min(pipCount - 1, Math.round((clamped / w) * (pipCount - 1))));
			snappedVal = pipSteps[index];
		} else {
			const raw = min + (clamped / w) * (max - min);
			snappedVal = Math.max(min, Math.min(max, Math.round((raw - min) / step) * step + min));
		}
		const snappedPercent = max === min ? 0 : (snappedVal - min) / (max - min);
		// Where the fill's edge and the handle line would sit at the snapped
		// value. Pips offset both from the plain percentage (see
		// pipsFillWidthStyle and pipsHandleLineLeftStyle): measuring the bar
		// to the bare percentage left a stub beside the handle when the
		// cursor was over the current value.
		const snappedFillX =
			variant === 'pips' ? snappedPercent * w + (20 - 20 * snappedPercent) : snappedPercent * w;
		const snappedLineX =
			variant === 'pips' ? snappedPercent * w + (12 - 24 * snappedPercent) : snappedPercent * w;

		// Current handle position — for pips, match the visual fill edge offset
		const currentPercent = fillPercent.get();
		let handleX: number;
		if (variant === 'pips') {
			const zo = zeroOffset.get();
			handleX = currentPercent * w + (20 - 20 * currentPercent - zo * 2.5);
		} else {
			handleX = currentPercent * w;
		}

		// Extend hover bar to container edges at extremes so there's no gap
		const edgeX = snappedVal === min ? 0 : snappedVal === max ? w : snappedFillX;
		const left = Math.min(handleX, edgeX);
		const width = Math.abs(edgeX - handleX);
		const gapPx = max === min ? 0 : (step / (max - min)) * w;
		hoverPreview = {
			left,
			width,
			snappedValue: snappedVal,
			// The tooltip's anchor: over the handle line's place.
			cursorX: snappedLineX,
			glide: gapPx >= STEP_GLIDE_MIN_GAP,
		};
	};

	// Sync fill on programmatic value change
	// Arrow keys land here too, springing on spring.fast; skipped during
	// either drag.
	$effect(() => {
		const v = value;
		const lo = min;
		const hi = max;
		const target = zeroTarget;
		untrack(() => {
			if (dragging || handleDragging) return;
			const percent = hi === lo ? 0 : Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
			animate(fillPercent, percent, spring.fast);
			animate(zeroOffset, v === lo ? target : 0, spring.fast);
		});
	});

	// Visual x over visual width: the ratio holds at any ancestor scale, so
	// no layout normalization is needed. Clamping maps presses in the 8px
	// gutters to min or max.
	const getValueFromX = (clientX: number) => {
		const rect = ref?.getBoundingClientRect();
		if (!rect) return min;
		const x = clientX - rect.left;
		const clamped = Math.max(0, Math.min(rect.width, x));
		if (variant === 'pips') {
			if (pipCount <= 1) return min;
			const index = Math.max(
				0,
				Math.min(pipCount - 1, Math.round((clamped / rect.width) * (pipCount - 1))),
			);
			return pipSteps[index];
		} else {
			const raw = min + (clamped / rect.width) * (max - min);
			const snapped = Math.round((raw - min) / step) * step + min;
			return Math.max(min, Math.min(max, snapped));
		}
	};

	const handlePointerDown = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
		if (disabled) return;
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		e.preventDefault();
		dragging = true;
		isPressed = true;
		// A press anywhere jumps to the snapped value; the fill springs there
		// on spring.fast.
		const newVal = getValueFromX(e.clientX);
		change(newVal);
		const newPercent = Math.max(0, Math.min(1, (newVal - min) / (max - min)));
		animate(fillPercent, newPercent, spring.fast);
		animate(zeroOffset, newVal === min ? zeroTarget : 0, spring.fast);
		e.currentTarget.setPointerCapture(e.pointerId);
	};

	const handlePointerMove = (e: PointerEvent) => {
		if (!dragging) return;
		const newVal = getValueFromX(e.clientX);
		change(newVal);
		const newPercent = Math.max(0, Math.min(1, (newVal - min) / (max - min)));
		// Scrubber: set directly, so the fill stays glued to the cursor.
		// Pips: spring per snap, so each jump between pips eases.
		if (variant === 'scrubber') {
			fillPercent.set(newPercent);
		} else {
			animate(fillPercent, newPercent, spring.fast);
		}
		animate(zeroOffset, newVal === min ? zeroTarget : 0, spring.fast);
	};

	// No settle step on release: every move already landed on a snapped value.
	const handlePointerUp = () => {
		dragging = false;
		isPressed = false;
		hoverPreview = null;
	};

	// Resize handle drag handlers (direct cursor position)
	// Unlike a row press, grabbing the handle sets the fill from the first
	// event with no spring; stopPropagation keeps the row's press handler
	// from also firing.
	const handleResizePointerDown = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
		if (disabled) return;
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		e.preventDefault();
		e.stopPropagation();
		handleDragging = true;
		isPressed = true;
		const newVal = getValueFromX(e.clientX);
		change(newVal);
		fillPercent.set(Math.max(0, Math.min(1, (newVal - min) / (max - min))));
		animate(zeroOffset, newVal === min ? zeroTarget : 0, spring.fast);
		e.currentTarget.setPointerCapture(e.pointerId);
	};

	const handleResizePointerMove = (e: PointerEvent) => {
		if (!handleDragging) return;
		const newVal = getValueFromX(e.clientX);
		change(newVal);
		fillPercent.set(Math.max(0, Math.min(1, (newVal - min) / (max - min))));
		animate(zeroOffset, newVal === min ? zeroTarget : 0, spring.fast);
	};

	const handleResizePointerUp = () => {
		handleDragging = false;
		isPressed = false;
		hoverPreview = null;
	};

	const handleRadixChange = (newValues: number[]) => {
		change(newValues[0]);
	};

	// Hover or keyboard focus brightens the label and value and grows the
	// handle line.
	const isActive = $derived(isHovered || isFocused);

	// Svelte: motion values reach the DOM through `styleEffect`, written once first so the
	// first frame already holds them.
	const bind =
		(styles: Record<string, MotionValue<string>>): Attachment<HTMLElement> =>
		(node) => {
			for (const [key, mv] of Object.entries(styles)) {
				node.style.setProperty(
					key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
					mv.get(),
				);
			}
			return styleEffect(node, styles);
		};
	// Svelte: and the server draws the same first values, as motion/react writes a motion value's
	// current value into the markup.
	const first = (mv: MotionValue<string>) => untrack(() => mv.get());
	const textColor = $derived(isActive ? 'var(--foreground)' : 'var(--muted-foreground)');
	const outlineMotion = (): MotionProps => ({
		initial: false,
		animate: {
			outline: isFocused ? '1px solid var(--focus-ring, #6B97FF)' : '1px solid transparent',
		},
		transition: spring.fast,
	});
	// Svelte: the server's first frame, made once (PORTING.md, Motion); later changes to the
	// caller's `style` go through inlineStyle.
	const outlineMotionStyle = motionStyle(outlineMotion, () => props.style as string | undefined);
	const hoverLineMotion = (): MotionProps => ({
		initial: false,
		animate: { opacity: hoverPreview && !isPressed ? 1 : 0 },
		transition: { opacity: { duration: 0.15 } },
	});
	const pipsHandleMotion = (): MotionProps => ({
		initial: false,
		animate: {
			top: isActive ? 7 : 8,
			bottom: isActive ? 7 : 8,
			backgroundColor: isFocused
				? 'var(--foreground)'
				: isHovered
					? 'color-mix(in srgb, var(--foreground) 50%, transparent)'
					: 'color-mix(in srgb, var(--foreground) 25%, transparent)',
		},
		transition: spring.fast,
	});
	const pipsLabelMotion = (): MotionProps => ({
		initial: false,
		animate: { color: textColor },
		transition: spring.fast,
	});
	const pipsValueMotion = (): MotionProps => ({
		initial: false,
		animate: { color: textColor },
		transition: spring.fast,
	});
	const scrubberHandleMotion = (): MotionProps => ({
		initial: false,
		animate: {
			top: isActive ? 7 : 8,
			bottom: isActive ? 7 : 8,
			backgroundColor: isFocused
				? 'var(--foreground)'
				: isHovered
					? 'color-mix(in srgb, var(--foreground) 50%, transparent)'
					: 'color-mix(in srgb, var(--foreground) 25%, transparent)',
		},
		transition: spring.fast,
	});
	const scrubberLabelMotion = (): MotionProps => ({
		initial: false,
		animate: { color: textColor },
		transition: spring.fast,
	});
	const scrubberValueMotion = (): MotionProps => ({
		initial: false,
		animate: { color: textColor },
		transition: spring.fast,
	});
</script>

<!-- Hover state and the preview live on this wrapper, so the 8px gutters
     count as hovering too. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="relative w-full touch-none"
	onpointerenter={() => {
		if (!disabled) isHovered = true;
	}}
	onpointerleave={() => {
		if (!disabled) {
			isHovered = false;
			hoverPreview = null;
		}
	}}
	onmousemove={(e) => {
		if (disabled || dragging || handleDragging) return;
		computeHoverPreview(e.clientX);
	}}
>
	<!-- Extended hit area — 8px beyond each edge -->
	<!-- The row paints over its middle, so this only catches the 8px
	     gutters, which getValueFromX clamps to min or max. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="absolute cursor-ew-resize"
		style="left: -8px; right: -8px; top: 0px; bottom: 0px;"
		onpointerdown={handlePointerDown}
		onpointermove={handlePointerMove}
		onpointerup={handlePointerUp}
		onpointercancel={handlePointerUp}
	></div>
	<!-- Hover value tooltip — outside overflow-hidden container. Between
	     steps far enough apart it glides from one to the next. -->
	<StepHoverValue
		open={!!hoverPreview?.glide && showHoverTooltip && !isPressed}
		step={hoverPreview?.glide
			? { value: hoverPreview.snappedValue, x: hoverPreview.cursorX }
			: null}
		inset={-6}
		{formatValue}
	/>
	{#if hoverPreview && showHoverTooltip && !isPressed && !hoverPreview.glide}
		<div
			class="absolute -translate-x-1/2 pointer-events-none z-20"
			style:left="{hoverPreview.cursorX}px"
			style:top="-30px"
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

	<!-- The focus ring is an outline 2px outside the row, which the row's
	     own overflow-hidden can't clip. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		bind:this={ref}
		class={cn(
			'relative w-full h-8 select-none touch-none border border-border overflow-hidden outline-offset-2',
			variant === 'scrubber' ? 'flex items-center gap-3 px-4 cursor-ew-resize' : 'cursor-ew-resize',
			shape.bg,
			disabled && 'opacity-50 pointer-events-none',
			className,
		)}
		{@attach motion(outlineMotion)}
		onpointerdown={handlePointerDown}
		onpointermove={handlePointerMove}
		onpointerup={handlePointerUp}
		onpointercancel={handlePointerUp}
		{...props}
		style={outlineMotionStyle}
		{@attach inlineStyle(() => props.style as string | undefined)}
	>
		<!-- Invisible Base UI Slider for keyboard nav + a11y -->
		<!-- [&_*]:pointer-events-none keeps its thumb off the hit path too, so
		     presses always reach the row. -->
		<SliderPrimitive.Root
			value={[value]}
			onValueChange={(v) => handleRadixChange(v as number[])}
			{min}
			{max}
			{step}
			{disabled}
			class="absolute inset-0 opacity-0 pointer-events-none [&_*]:pointer-events-none"
		>
			<SliderPrimitive.Control class="w-full h-full">
				<SliderPrimitive.Track class="w-full h-full">
					<SliderPrimitive.Indicator />
				</SliderPrimitive.Track>
				<SliderPrimitive.Thumb
					index={0}
					aria-label={label}
					class="block outline-none"
					onfocus={(e) => {
						if ((e.currentTarget as HTMLElement).matches(':focus-visible')) isFocused = true;
					}}
					onblur={() => (isFocused = false)}
				/>
			</SliderPrimitive.Control>
		</SliderPrimitive.Root>

		<!-- Hover preview -->
		<!-- Same 40% accent bar as the compact design, from the fill edge to
		     the snapped hover value. Unrounded; at min or max the row's clip
		     rounds its outer end. -->
		<div
			class="absolute inset-y-0 pointer-events-none z-[3]"
			style={motionStyle(hoverLineMotion)}
			{@attach motion(hoverLineMotion)}
			style:left="{hoverPreview ? hoverPreview.left : 0}px"
			style:width="{hoverPreview ? hoverPreview.width : 0}px"
			style:background-color="color-mix(in srgb, var(--color-accent) 40%, transparent)"
		></div>

		<!-- Pips: dots layer — z-[1] -->
		{#if variant === 'pips'}
			<div
				class="absolute inset-0 flex justify-between items-center px-3 pointer-events-none z-[1]"
				style:-webkit-mask-image={first(pipsMaskStyle)}
				style:mask-image={first(pipsMaskStyle)}
				{@attach bind({ WebkitMaskImage: pipsMaskStyle, maskImage: pipsMaskStyle })}
			>
				{#each pipSteps as pipValue (pipValue)}
					<!-- The active pip goes full foreground. At rest it only shows at
					     min; elsewhere the mask hides it behind the handle line. -->
					{@const isActivePip = pipValue === value}
					{@const pipMotion = (): MotionProps => ({
						initial: false,
						animate: {
							backgroundColor: isActivePip ? 'var(--foreground)' : 'var(--muted-foreground)',
							opacity: isActivePip ? 1 : 0.3,
						},
						transition: spring.fast,
					})}
					<div
						class="relative flex items-center justify-center"
						style:width="{PIP_SIZE}px"
						style:height="{PIP_SIZE}px"
					>
						<div
							class="rounded-full"
							style={motionStyle(pipMotion)}
							{@attach motion(pipMotion)}
							style:width="{PIP_SIZE}px"
							style:height="{PIP_SIZE}px"
						></div>
					</div>
				{/each}
			</div>
		{/if}

		<!-- Pips: label + value BG layer — z-[2] (occludes dots behind text) -->
		<!-- Transparent-text copies of the label and value on bg-background,
		     sized like the visible text so pips never cross the words. -->
		{#if variant === 'pips'}
			<div
				class="absolute inset-0 flex items-center px-2 z-[2] pointer-events-none"
				aria-hidden="true"
			>
				{#if label}
					<span
						class="text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] px-2 bg-background text-transparent select-none"
					>
						{label}
					</span>
				{/if}
				<span
					class="text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] tabular-nums ml-auto px-2 bg-background text-transparent select-none"
					style:min-width="{valueCh}ch"
				>
					{formatValue(value)}
				</span>
			</div>
		{/if}

		<!-- Pips: fill — z-[3] -->
		{#if variant === 'pips'}
			<div
				class="absolute left-0 top-0 bottom-0 pointer-events-none z-[3]"
				style:background-color="var(--active)"
				style:width={first(pipsFillWidthStyle)}
				{@attach bind({ width: pipsFillWidthStyle })}
			></div>
		{/if}

		<!-- Pips: handle line — z-[3] -->
		<!-- 2px wide. Active (hover or focus) shrinks the inset 8 → 7, 2px
		     taller in all; color steps 25% → 50% → 100% foreground for rest,
		     hover, focus. -->
		{#if variant === 'pips'}
			<div
				class="absolute rounded-full pointer-events-none z-[3]"
				style={motionStyle(pipsHandleMotion)}
				{@attach motion(pipsHandleMotion)}
				style:width="2px"
				style:left={first(pipsHandleLineLeftStyle)}
				{@attach bind({ left: pipsHandleLineLeftStyle })}
			></div>
		{/if}

		<!-- Pips: label + value text layer — z-[4] -->
		{#if variant === 'pips'}
			<div class="absolute inset-0 flex items-center px-2 z-[4] pointer-events-none">
				{#if label}
					<span
						class="text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] px-2"
						style={motionStyle(pipsLabelMotion)}
						{@attach motion(pipsLabelMotion)}
					>
						{label}
					</span>
				{/if}
				<!-- minWidth reserves the widest end's length in ch, so the value
				     slot keeps its width as the number changes. -->
				<span
					class="text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] tabular-nums ml-auto px-2"
					style={motionStyle(pipsValueMotion)}
					{@attach motion(pipsValueMotion)}
					style:min-width="{valueCh}ch"
					style:text-align="right"
				>
					{formatValue(value)}
				</span>
			</div>
		{/if}

		<!-- Scrubber: fill -->
		<!-- Width maps straight from fillPercent, with no offsets. -->
		{#if variant === 'scrubber'}
			<div
				class="absolute left-0 top-0 bottom-0 pointer-events-none"
				style:background-color="var(--active)"
				style:width={first(fillWidthStyle)}
				{@attach bind({ width: fillWidthStyle })}
			></div>
		{/if}

		<!-- Scrubber: handle line -->
		<!-- Same sizes and color steps as the pips line. -->
		{#if variant === 'scrubber'}
			<div
				class="absolute rounded-full pointer-events-none z-10"
				style={motionStyle(scrubberHandleMotion)}
				{@attach motion(scrubberHandleMotion)}
				style:width="2px"
				style:left={first(handleLineLeftStyle)}
				{@attach bind({ left: handleLineLeftStyle })}
			></div>
		{/if}

		<!-- Scrubber: label -->
		{#if variant === 'scrubber' && label}
			<span
				class="text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] shrink-0 z-10"
				style={motionStyle(scrubberLabelMotion)}
				{@attach motion(scrubberLabelMotion)}
			>
				{label}
			</span>
		{/if}

		<!-- Scrubber: flex-1 spacer + value -->
		{#if variant === 'scrubber'}
			<div class="flex-1"></div>
			<span
				class="text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] shrink-0 tabular-nums text-right z-10"
				style={motionStyle(scrubberValueMotion)}
				{@attach motion(scrubberValueMotion)}
				style:min-width="{valueCh}ch"
			>
				{formatValue(value)}
			</span>
		{/if}

		<!-- Resize handle (scrubber only) -->
		<!-- An 8px grab strip at the handle line, above the text (z-20). -->
		{#if variant === 'scrubber'}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="absolute top-0 bottom-0 w-2 cursor-ew-resize z-20"
				style:left={first(handleLeftStyle)}
				{@attach bind({ left: handleLeftStyle })}
				onpointerdown={handleResizePointerDown}
				onpointermove={handleResizePointerMove}
				onpointerup={handleResizePointerUp}
				onpointercancel={handleResizePointerUp}
			></div>
		{/if}
	</div>
</div>
