<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ d26eb157 (SaturationSquare) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { nestedRadius, useShape } from '#lib/shape-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { clamp01, hsvToRgb, SQUARE_HEIGHT } from './color-picker.svelte.js';

	interface SaturationSquareProps {
		h: number;
		s: number;
		v: number;
		onChange: (s: number, v: number) => void;
	}

	// The HSV plane at the current hue: x = saturation 0 → 1, y = value 1 → 0.
	// Pointer position maps straight to state with no color math, and because
	// only S and V change here, dragging into the gray or black edge leaves the
	// hue untouched. Keyboard: arrows nudge S (left/right) and V (up/down) by
	// 0.01, Shift by 0.1, clamped at the edges.
	let { h, s, v, onChange }: SaturationSquareProps = $props();

	let ref = $state<HTMLDivElement | null>(null);
	// State (not a ref): this gates the ghost hover cursor during render, and a
	// ref mutation wouldn't re-render, letting the ghost stick around.
	let dragging = $state(false);
	let hasMoved = false;
	let focused = $state(false);
	let hovered = $state(false);
	let cursorPos = $state<{ x: number; y: number } | null>(null);
	const shape = useShape();
	// The square is the first surface inside the picker's 12px padding. Its
	// corner follows the panel rather than reusing the popup-specific p-1 pair.
	const radius = $derived(nestedRadius(shape.containerRadius, 12));
	// Rounded: 12px - 12px = 0, square corners. Pill: 24px - 12px = 12px.
	// The thumb and its hover ghost go square with sharp, round otherwise.
	const thumbRadius = $derived(shape.variant === 'sharp' ? 'rounded-none' : 'rounded-full');

	function updateFromPointer(clientX: number, clientY: number) {
		const rect = ref?.getBoundingClientRect();
		if (!rect) return;
		const x = clamp01((clientX - rect.left) / rect.width);
		const y = clamp01((clientY - rect.top) / rect.height);
		onChange(x, 1 - y);
	}

	// The ghost ring's position, tracked apart from the value: it follows every
	// move so hover previews where a press will land.
	function updateCursorPos(clientX: number, clientY: number) {
		const rect = ref?.getBoundingClientRect();
		if (!rect) return;
		cursorPos = {
			x: clamp01((clientX - rect.left) / rect.width) * 100,
			y: clamp01((clientY - rect.top) / rect.height) * 100,
		};
	}

	// Primary button only. The press itself sets the color (no drag needed),
	// and pointer capture keeps the drag alive past the edges, where the
	// clamp in updateFromPointer pins the thumb to the border.
	function onPointerDown(e: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		e.preventDefault();
		dragging = true;
		hasMoved = false;
		e.currentTarget.setPointerCapture(e.pointerId);
		updateFromPointer(e.clientX, e.clientY);
	}

	function onPointerMove(e: PointerEvent) {
		updateCursorPos(e.clientX, e.clientY);
		if (!dragging) return;
		hasMoved = true;
		updateFromPointer(e.clientX, e.clientY);
	}

	function onPointerUp() {
		dragging = false;
		hasMoved = false;
	}

	function onKeyDown(e: KeyboardEvent) {
		const step = e.shiftKey ? 0.1 : 0.01;
		let nextS = s,
			nextV = v,
			handled = true;
		if (e.key === 'ArrowLeft') nextS = clamp01(s - step);
		else if (e.key === 'ArrowRight') nextS = clamp01(s + step);
		else if (e.key === 'ArrowUp') nextV = clamp01(v + step);
		else if (e.key === 'ArrowDown') nextV = clamp01(v - step);
		else handled = false;
		if (handled) {
			e.preventDefault();
			onChange(nextS, nextV);
		}
	}

	const thumbColor = $derived.by(() => {
		const { r, g, b } = hsvToRgb(h, s, v);
		return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
	});
	const thumbMotion = (): MotionProps => ({
		initial: false,
		animate: {
			left: `${s * 100}%`,
			top: `${(1 - v) * 100}%`,
			width: 18,
			height: 18,
		},
		transition: { duration: 0 },
	});
</script>

<!-- role="application" hands the arrow keys to this widget. The 2px focus
     ring shows only when :focus-visible matches (keyboard), never after a
     press. cursor-none hides the OS cursor: the ghost ring stands in for it,
     and while dragging the thumb sits under the pointer. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (role="application" takes the keys) -->
<div
	bind:this={ref}
	role="application"
	aria-label="Saturation and brightness"
	tabindex={0}
	onfocus={(e) => {
		if (e.currentTarget.matches(':focus-visible')) focused = true;
	}}
	onblur={() => (focused = false)}
	onpointerenter={() => (hovered = true)}
	onpointerleave={() => {
		hovered = false;
		cursorPos = null;
	}}
	onpointerdown={onPointerDown}
	onpointermove={onPointerMove}
	onpointerup={onPointerUp}
	onkeydown={onKeyDown}
	class={cn('relative w-full select-none touch-none cursor-none outline-none')}
	style:height="{SQUARE_HEIGHT}px"
	style:border-radius="{radius}px"
	style:box-shadow={focused ? '0 0 0 2px var(--focus-ring, #6B97FF)' : undefined}
>
	<!-- Black rising from the bottom over white → pure hue: exactly the HSV
	     plane for this hue, drawn by CSS. -->
	<div
		class="absolute inset-0 overflow-hidden"
		style:border-radius="{radius}px"
		style:background="linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff,
		hsl({h}, 100%, 50%))"
	></div>
	<!-- 18px thumb filled with the live color; 1px white border plus a 1px
	     black ring keeps it visible on light and dark regions alike.
	     Duration 0 so it never lags the pointer. -->
	<div
		class={cn('absolute pointer-events-none', thumbRadius)}
		style={motionStyle(thumbMotion)}
		{@attach motion(thumbMotion)}
		style:transform="translate(-50%, -50%)"
		style:border="1px solid white"
		style:box-shadow="0 0 0 1px rgba(0,0,0,1)"
		style:background-color={thumbColor}
	></div>
	<!-- Ghost ring: the stand-in cursor while hovering. Same 18px as the
	     thumb but hollow and 55% white, so it never reads as the value.
	     Hidden while dragging, when the real thumb is under the pointer. -->
	{#if hovered && !dragging && cursorPos}
		<div
			class={cn('absolute pointer-events-none', thumbRadius)}
			style:left="{cursorPos.x}%"
			style:top="{cursorPos.y}%"
			style:width="18px"
			style:height="18px"
			style:transform="translate(-50%, -50%)"
			style:border="2px solid rgba(255, 255, 255, 0.55)"
			style:box-shadow="0 0 0 1px rgba(0, 0, 0, 0.2)"
		></div>
	{/if}
</div>
