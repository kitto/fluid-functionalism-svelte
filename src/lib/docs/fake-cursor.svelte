<!-- Ported from mickadesign/fluid-functionalism lib/docs/fake-cursor.tsx @ 033f95e7 (FakeCursor) -->
<script lang="ts">
	/** A scripted pointer for demos, so a behaviour shows without the reader
	 *  moving. The arrow's tip sits at (x, y) in the positioned parent. */
	let { x, y }: { x: number; y: number } = $props();
</script>

<!-- The arrow's tip sits 3px in from the SVG's corner. -->
<span
	aria-hidden="true"
	class="pointer-events-none absolute -left-[3px] -top-[3px] z-30"
	style:transform="translateX({x}px) translateY({y}px)"
>
	<svg width="18" height="18" viewBox="0 0 24 24">
		<path
			d="m4 4 7.07 17 2.51-7.39L21 11.07z"
			stroke-width="1.5"
			stroke-linejoin="round"
			class="fill-foreground stroke-background"
		/>
	</svg>
</span>
