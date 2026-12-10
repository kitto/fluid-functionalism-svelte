<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (SliderPreview) -->
<script lang="ts">
	import { Slider } from '#lib/components/ui/slider/index.js';
	import { SLIDER_OPACITY, SLIDER_VOLUME } from '../demo-data.js';

	let basic = $state<number>(SLIDER_OPACITY.initial);
	let volume = $state<number>(SLIDER_VOLUME.initial);
</script>

<div class="flex flex-col gap-8 w-full max-w-[280px]">
	<div class="flex flex-col gap-1.5 w-full">
		<div class="flex items-center justify-between text-site-body">
			<span class="text-muted-foreground">{SLIDER_OPACITY.label}</span>
			<span class="text-muted-foreground tabular-nums">{basic}</span>
		</div>
		<Slider
			value={basic}
			onChange={(v: number | [number, number]) => (basic = v as number)}
			showValue={false}
		/>
	</div>
	<Slider
		variant="scrubber"
		label={SLIDER_VOLUME.label}
		value={volume}
		onChange={(v: number | [number, number]) => (volume = v as number)}
		min={0}
		max={100}
		formatValue={(v: number) => `${v}%`}
	/>
</div>
