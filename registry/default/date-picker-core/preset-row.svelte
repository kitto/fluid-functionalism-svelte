<!-- Ported from mickadesign/fluid-functionalism registry/default/date-picker-core.tsx @ 6c7bfa59 (PresetRow) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		useRegisterFluidHoverItem,
		type UseFluidHoverReturn,
	} from '#lib/hooks/use-fluid-hover.svelte.js';
	import type { DatePickerPreset } from './date-picker-core.js';

	let {
		index,
		registerItem,
		preset,
		active,
		selected,
		onPick,
	}: {
		index: number;
		registerItem: UseFluidHoverReturn['registerItem'];
		preset: DatePickerPreset;
		active: boolean;
		selected: boolean;
		onPick: () => void;
	} = $props();

	let ref = $state<HTMLButtonElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);
	const sizeClasses = useSize();
	const shape = usePopupShape();
</script>

<button
	bind:this={ref}
	type="button"
	data-preset-index={index}
	aria-pressed={selected}
	onclick={onPick}
	class={cn(
		'relative z-10 flex shrink-0 cursor-pointer items-center text-left whitespace-nowrap outline-none',
		shape.bg,
		'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
		sizeClasses.control,
		sizeClasses.itemPx,
		sizeClasses.text,
		'transition-[color] duration-80',
		selected || active ? 'text-foreground' : 'text-muted-foreground',
	)}
>
	<span class="inline-grid">
		<!-- Trimmed like the visible label, so both boxes match and the
		     label sits centered in the row. -->
		<span
			aria-hidden="true"
			class="invisible col-start-1 row-start-1 [text-box:trim-both_cap_alphabetic]"
			style={`font-variation-settings: ${fontWeights.semibold}`}
		>
			{preset.label}
		</span>
		<span
			class="col-start-1 row-start-1 transition-[color,font-variation-settings] duration-80 [text-box:trim-both_cap_alphabetic]"
			style={`font-variation-settings: ${selected ? fontWeights.semibold : fontWeights.normal}`}
		>
			{preset.label}
		</span>
	</span>
</button>
