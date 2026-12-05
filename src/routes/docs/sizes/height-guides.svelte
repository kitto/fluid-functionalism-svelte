<!-- Ported from mickadesign/fluid-functionalism app/docs/sizes/toolbar-demo.tsx @ 6c7bfa59 (HeightGuides) -->
<script lang="ts">
	/** Spec-sheet height guides for a toolbar row: an accent line along the row's
	 *  top and bottom edges, and a double-headed arrow with the height on the
	 *  right. Desktop-only decoration — on phones it would collide with the
	 *  wrapped controls. */
	import { fontWeights } from '#lib/font-weight.js';
	import { ACCENT_VAR } from '#lib/accent.js';

	let { height }: { height: number } = $props();
</script>

<div aria-hidden="true" class="pointer-events-none hidden sm:block">
	<div
		class="absolute inset-x-0 top-0 h-px"
		style:background-color={ACCENT_VAR}
		style:opacity="0.5"
	></div>
	<div
		class="absolute inset-x-0 bottom-0 h-px"
		style:background-color={ACCENT_VAR}
		style:opacity="0.5"
	></div>
	<div class="absolute right-0 inset-y-0 flex items-center gap-1">
		<svg width={8} {height} viewBox="0 0 8 {height}" fill="none" style:color={ACCENT_VAR}>
			<path
				d="M4,1.5 V{height - 1.5}"
				stroke="currentColor"
				stroke-width={1.25}
				stroke-linecap="round"
			/>
			<path
				d="M1.5,5 L4,1.5 L6.5,5"
				stroke="currentColor"
				stroke-width={1.25}
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<path
				d="M1.5,{height - 5} L4,{height - 1.5} L6.5,{height - 5}"
				stroke="currentColor"
				stroke-width={1.25}
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
		<span
			class="text-site-caption tabular-nums text-foreground"
			style:font-variation-settings={fontWeights.semibold}
		>
			{height}px
		</span>
	</div>
</div>
