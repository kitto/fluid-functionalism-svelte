<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ d26eb157 (SwatchCell) -->
<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { nestedRadius, useShape } from '#lib/shape-context/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { CHECKER_BG, SWATCH_HAIRLINE } from './color-picker.svelte.js';

	// One cell of the strip: the swatch with 4px of room, so the cells tile with
	// no gap and the hover background, a cell wide, rings the swatch. The cell is
	// the button; the swatch inside only paints. Selected, the foreground fills
	// a band 2px in, as a Calendar range end fills its cell: a 2px frame round
	// the swatch that no swatch color can swallow, the hover background gliding
	// beneath it.
	interface SwatchCellProps extends Omit<HTMLButtonAttributes, 'color' | 'onclick'> {
		color: string;
		label?: string;
		index: number;
		selected: boolean;
		/** The pointer is on this cell. */
		lit: boolean;
		/** …and pressing. */
		pressed: boolean;
		registerItem: (index: number, element: HTMLElement | null, owner?: HTMLElement) => void;
		onPick: (color: string) => void;
		ref?: HTMLButtonElement | null;
	}

	// The rest props: a labeled cell is a Tooltip's trigger, which hands it its
	// pointer and focus handlers.
	let {
		color,
		label,
		index,
		selected,
		lit,
		pressed,
		registerItem,
		onPick,
		class: className,
		ref = $bindable(null),
		...props
	}: SwatchCellProps = $props();

	const shape = useShape();
	let node = $state<HTMLButtonElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => node,
	);
	$effect.pre(() => {
		ref = node;
	});
</script>

<button
	{...props}
	bind:this={node}
	type="button"
	aria-label={label ?? `Select color ${color}`}
	aria-pressed={selected}
	class={cn(
		'relative z-10 shrink-0 cursor-pointer p-1 outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
		shape.container,
		className,
	)}
	onclick={() => onPick(color)}
>
	<!-- The selected band, 2px in. Under the pointer it dims a step,
	     the way a solid Button answers hover, and pressed it thins by
	     1px a side, as the hover fill does. -->
	<!-- Concentric with the cell. -->
	<span
		aria-hidden="true"
		class={cn(
			'absolute bg-foreground transition-[opacity,inset,border-radius] duration-80',
			lit && pressed ? 'inset-[3px]' : 'inset-0.5',
			!selected ? 'opacity-0' : lit && !pressed ? 'opacity-80' : 'opacity-100',
		)}
		style:border-radius="{nestedRadius(shape.containerRadius, lit && pressed ? 3 : 2)}px"
	></span>
	<span
		class={cn('relative block size-7 overflow-hidden', shape.bg)}
		style="{CHECKER_BG}; box-shadow: {SWATCH_HAIRLINE}"
	>
		<span class="absolute inset-0" style:background-color={color}></span>
	</span>
</button>
