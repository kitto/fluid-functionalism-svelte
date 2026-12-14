<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ d26eb157 (HueSlider) -->
<script lang="ts">
	import { Slider } from '#lib/components/ui/slider/index.js';

	// Both rails use Slider; passing trackStyle / hideFill / thumbColor routes it
	// to its compact engine at any size. hideFill because the gradient is the
	// track and a fill would paint over it. The hue thumb shows the pure hue
	// (full S and V) it sits on; 0 and 360 are both red, the two ends of the rail.
	let { h, onChange }: { h: number; onChange: (h: number) => void } = $props();

	const hueColor = $derived(`hsl(${h}, 100%, 50%)`);
	const background =
		'linear-gradient(to right, hsl(0,100%,50%), hsl(60,100%,50%), hsl(120,100%,50%), hsl(180,100%,50%), hsl(240,100%,50%), hsl(300,100%,50%), hsl(360,100%,50%))';
</script>

<!-- Svelte: trackStyle is a CSS declaration string. -->
<Slider
	value={h}
	onChange={(v) => onChange(typeof v === 'number' ? v : v[0])}
	min={0}
	max={360}
	step={1}
	showValue={false}
	hideFill
	thumbColor={hueColor}
	thumbBorderColor="rgba(255,255,255,0.9)"
	trackStyle="background: {background}; border-color: transparent"
	aria-label="Hue"
/>
