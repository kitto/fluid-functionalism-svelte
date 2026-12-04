<!-- Ported from mickadesign/fluid-functionalism registry/default/date-picker-core.tsx @ 6c7bfa59 (PresetList) -->
<script lang="ts">
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import PresetRow from './preset-row.svelte';
	import { sameDay, type DatePickerPreset, type DateRange } from './date-picker-core.js';

	let {
		presets,
		value,
		onPick,
	}: {
		presets: DatePickerPreset[];
		value: DateRange | undefined;
		onPick: (preset: DatePickerPreset) => void;
	} = $props();

	const shape = usePopupShape();
	let ref = $state<HTMLDivElement | null>(null);
	const hover = useFluidHover(
		() => ref,
		() => ({ axis: 'xy' }),
	);
</script>

<div
	bind:this={ref}
	role="group"
	aria-label="Presets"
	data-slot="date-picker-presets"
	class="relative flex flex-col gap-0.5 p-1"
	{...hover.handlers}
	onfocusin={(e) => {
		const i = Number((e.target as HTMLElement).getAttribute('data-preset-index'));
		if (!Number.isNaN(i)) hover.setActiveIndex(i);
	}}
	onfocusout={(e) => {
		if (!e.currentTarget.contains(e.relatedTarget as Node)) hover.setActiveIndex(null);
	}}
>
	<FluidHoverHighlight {hover} class={shape.bg} />
	{#each presets as preset, i (preset.label)}
		<PresetRow
			index={i}
			registerItem={hover.registerItem}
			{preset}
			active={hover.activeIndex === i}
			selected={sameDay(value?.from, preset.range.from) && sameDay(value?.to, preset.range.to)}
			onPick={() => onPick(preset)}
		/>
	{/each}
</div>
