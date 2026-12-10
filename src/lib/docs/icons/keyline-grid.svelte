<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (KeylineGrid) -->
<script lang="ts">
	/** The 24 grid behind a glyph on black: pixel cells, the canvas frame and its
	 *  diagonals, and the keyshapes at `guide` radius, the diamond included.
	 *  `frame` rounds the canvas, in px: the grid is cut to that radius and the
	 *  frame drawn along it, so it sits flush in a rounded surface. */
	import { PIXEL_LINES, diamondKeyshape } from './sections.svelte.js';

	let {
		guide,
		frame,
		class: className,
	}: { guide: number; frame?: number; class?: string } = $props();
</script>

<svg
	viewBox="0 0 24 24"
	class={className}
	fill="none"
	stroke="#444"
	stroke-width={0.07}
	style:border-radius={frame === undefined ? undefined : `${frame}px`}
	style:box-shadow={frame === undefined ? undefined : 'inset 0 0 0 0.75px #444'}
>
	<path d={PIXEL_LINES} stroke="#1f1f1f" stroke-width={0.04} />
	<!-- Half a stroke in, so no edge of the frame falls outside the canvas. -->
	{#if frame === undefined}<rect x="0.035" y="0.035" width="23.93" height="23.93" />{/if}
	<path d="M0 0l24 24M24 0L0 24" />
	<circle cx="12" cy="12" r="10" />
	<rect x="3" y="3" width="18" height="18" rx={guide} />
	<rect x="4" y="2" width="16" height="20" rx={guide} />
	<rect x="2" y="4" width="20" height="16" rx={guide} />
	<path d={diamondKeyshape(guide)} />
</svg>
