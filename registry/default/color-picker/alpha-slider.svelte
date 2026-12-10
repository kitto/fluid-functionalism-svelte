<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ d26eb157 (AlphaSlider) -->
<script lang="ts">
	import { Slider } from '#lib/components/ui/slider/index.js';

	let {
		a,
		solidColor,
		solidR,
		solidG,
		solidB,
		onChange,
	}: {
		a: number;
		solidColor: string;
		solidR: number;
		solidG: number;
		solidB: number;
		onChange: (a: number) => void;
	} = $props();

	// Use color-aware transparent stop (same hue, alpha 0) so the gradient stays
	// chromatically consistent and reaches fully opaque at 100% with no edge gap.
	const transparentColor = $derived(`rgba(${solidR}, ${solidG}, ${solidB}, 0)`);
</script>

<!-- Alpha runs on whole percents (0..100, step 1). The gradient layers over
     the same 8px checker as the tiles, and the thumb shows the opaque color.
     Svelte: trackStyle is a CSS declaration string. -->
<Slider
	value={Math.round(a * 100)}
	onChange={(v) => onChange((typeof v === 'number' ? v : v[0]) / 100)}
	min={0}
	max={100}
	step={1}
	showValue={false}
	hideFill
	thumbColor={solidColor}
	thumbBorderColor="rgba(255,255,255,0.9)"
	trackStyle="background-image: linear-gradient(to right, {transparentColor} 0%, {solidColor} 98%), conic-gradient(var(--checker-a) 0 25%, var(--checker-b) 0 50%, var(--checker-a) 0 75%, var(--checker-b) 0); background-size: 100% 100%, 8px 8px; border-width: 0"
	aria-label="Alpha"
/>
