<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 033f95e7 (ColorTile) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { CHECKER_BG } from './color-picker.svelte.js';

	interface ColorTileProps {
		color: string;
		size?: number;
		class?: string;
		/** Svelte: a CSS declaration string, for CSSProperties. */
		style?: string;
	}

	// The color paints on a child layer over the checker, and an inset 1px
	// hairline at 25% gray outlines the tile so white or near-transparent
	// colors don't vanish into the surface.
	let { color, size = 24, class: className, style }: ColorTileProps = $props();
	const shape = useShape();
</script>

<span
	class={cn('inline-block relative shrink-0 overflow-hidden', shape.bg, className)}
	style="width: {size}px; height: {size}px; {CHECKER_BG}; box-shadow: inset 0 0 0 1px rgba(127,127,127,0.25);{style
		? ` ${style}`
		: ''}"
>
	<span class="absolute inset-0" style:background-color={color}></span>
</span>
