<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (SelectMarker) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';

	/** The empty selection box the row highlight carries: the Checkbox's own
	 *  box at rest, in the place a row's box sits (8px in, centered on the
	 *  first line). `shown` is off on a row that draws its own (checked) or
	 *  has none to offer (it can't be selected). */
	let { shown, left, top }: { shown: boolean; left: number; top: boolean } = $props();
	const size = useSize();
	const shape = useShape();
	const compact = $derived(size.variant === 'compact');
	const sharp = $derived(shape.variant === 'sharp');
</script>

<span
	aria-hidden="true"
	class={cn(
		'absolute flex items-center transition-opacity duration-80 group-data-own-box/carry:opacity-0 [@media(hover:none)]:hidden',
		// Where the row's own box sits: on the first line of a row that
		// reads from the top, else in the middle of the row, whatever its
		// height (a fixed 36px slot sat 2px high in a 40px row).
		top ? (compact ? 'top-0 h-7' : 'top-0 h-9') : 'inset-y-0',
		!shown && 'opacity-0',
	)}
	style:left="{left}px"
>
	<span
		class={cn(
			'border-[1.5px] border-solid border-border',
			compact ? 'size-[14px]' : 'size-4',
			sharp ? 'rounded-none' : compact ? 'rounded-[4px]' : 'rounded-[5px]',
		)}
	></span>
</span>
