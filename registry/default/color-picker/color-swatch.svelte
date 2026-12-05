<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 033f95e7 (ColorSwatch) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { CHECKER_BG, type ColorSwatchProps } from './color-picker.svelte.js';

	let {
		color,
		size = 28,
		selected,
		class: className,
		onmouseenter,
		onmouseleave,
		ref = $bindable(null),
		...props
	}: ColorSwatchProps = $props();

	const shape = useShape();
	let hovered = $state(false);
	// Rings are stacked box-shadows: the inset hairline, a 2px gap in the
	// page background, then a 2px outer ring (accent blue when selected,
	// 40% gray on hover). The gap keeps the ring readable on any swatch color.
	const ring = $derived(
		selected
			? 'inset 0 0 0 1px rgba(127,127,127,0.25), 0 0 0 2px var(--background), 0 0 0 4px var(--fluid-accent, #6B97FF)'
			: hovered
				? 'inset 0 0 0 1px rgba(127,127,127,0.25), 0 0 0 2px var(--background), 0 0 0 4px rgba(127,127,127,0.4)'
				: 'inset 0 0 0 1px rgba(127,127,127,0.25)',
	);
</script>

<button
	bind:this={ref}
	type="button"
	aria-label={`Select color ${color}`}
	class={cn(
		'relative shrink-0 overflow-hidden cursor-pointer outline-none transition-shadow duration-100',
		shape.bg,
		className,
	)}
	style="width: {size}px; height: {size}px; {CHECKER_BG}; box-shadow: {ring}"
	onmouseenter={(e) => {
		hovered = true;
		onmouseenter?.(e);
	}}
	onmouseleave={(e) => {
		hovered = false;
		onmouseleave?.(e);
	}}
	{...props}
>
	<span class="absolute inset-0" style:background-color={color}></span>
</button>
