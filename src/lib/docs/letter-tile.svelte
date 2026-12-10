<!-- Ported from mickadesign/fluid-functionalism lib/docs/workspace-demo.tsx @ d26eb157 (LetterTile) -->
<script lang="ts">
	// A letter tile drawn in a MenuItem's icon slot. `className` must flow through: MenuItem
	// stacks the icon in a grid cell via `col-start-1 row-start-1` classes — dropping them would
	// land the visible tile in a second grid row, below the invisible sizer.
	import { useShape } from '#lib/shape-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';

	let {
		letter,
		colorClasses,
		size = 16,
		class: className,
	}: { letter: string; colorClasses: string; size?: number | string; class?: string } = $props();
	const shape = useShape();
</script>

<span
	class="relative flex shrink-0 {className ?? ''}"
	style:width="{size}px"
	style:height="{size}px"
>
	<span
		class="absolute top-1/2 left-1/2 flex size-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-[10px] {{
			pill: 'rounded-full',
			rounded: 'rounded-md',
			sharp: 'rounded-[1px]',
		}[shape.variant]} {colorClasses}"
		style:font-variation-settings={fontWeights.semibold}
	>
		{letter}
	</span>
</span>
