<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (WeightsTile) -->
<script lang="ts" module>
	import { strokeWeight } from './sections.svelte.js';

	// ── Every stroke with its matching text weight ───────────────

	// The strokes a page can set and the body weight each one gives its text:
	// 250 / 300 / 350 / 400 / 450.
	const STROKE_STEPS = [1, 1.25, 1.5, 1.75, 2].map((stroke) => ({
		stroke,
		weight: strokeWeight(stroke, 400, 1),
	}));
	/** The stroke whose body weight is nearest `weight`, for the weight slider. */
	const strokeForWeight = (weight: number) =>
		STROKE_STEPS.reduce((a, b) =>
			Math.abs(b.weight - weight) < Math.abs(a.weight - weight) ? b : a,
		).stroke;
</script>

<script lang="ts">
	/** One icon and one word at a stroke and the weight it gives the page's
	 *  text, with a slider for each: they move together. When the page lets the
	 *  tiles set its stroke (StrokeWeight's onStrokeChange), the sliders set the
	 *  whole page's. */
	import { Slider } from '#lib/components/ui/slider/index.js';
	import {
		useAllIcons,
		usePageStroke,
		useSetPageStroke,
		useTileRadius,
	} from './sections.svelte.js';

	const icons = useAllIcons();
	const radius = useTileRadius();
	// The page's icons may already be scaled to its stroke (usePageStroke):
	// undo it, so each one draws at its own.
	const pageStroke = usePageStroke();
	const Icon = $derived(icons.search);
	// The page's stroke when the page lets the sliders set it (every icon and
	// text on the page follows), else the tile's own.
	const setPageStroke = useSetPageStroke();
	let ownStroke = $state(1.5);
	const stroke = $derived(setPageStroke ? pageStroke.stroke : ownStroke);
	const setStroke = (s: number) => (setPageStroke ? setPageStroke(s) : (ownStroke = s));
	const current = $derived(STROKE_STEPS.find((s) => s.stroke === stroke) ?? STROKE_STEPS[2]);
</script>

<div
	style:border-radius={radius.tile}
	class="@container relative overflow-hidden bg-[#141414] px-6 pb-10 pt-16 md:col-span-2"
>
	<div class="flex flex-col items-center gap-6" style:color="#fff">
		<div class="flex items-center gap-4">
			{#if Icon}<Icon
					size={56}
					strokeWidth={(current.stroke * 1.5) / pageStroke.stroke}
					class="size-12 @3xl:size-16"
				/>{/if}
			<span
				class="weight-fixed text-[40px] leading-none @3xl:text-[56px]"
				style:font-variation-settings="'wght' {current.weight}, 'opsz' 14"
			>
				Search
			</span>
		</div>
		<!-- Two sliders, one value: the stroke and the weight it gives the
		     text move together, whichever you drag. The tile is dark in
		     either theme: so are the sliders. -->
		<div class="dark flex w-full max-w-[280px] flex-col gap-2 text-foreground">
			<Slider
				size="default"
				value={stroke}
				onChange={(v: number | [number, number]) => setStroke(typeof v === 'number' ? v : v[0])}
				min={1}
				max={2}
				step={0.25}
				label="Stroke width"
				formatValue={(v: number) => `${v}px`}
			/>
			<Slider
				size="default"
				value={current.weight}
				onChange={(v: number | [number, number]) =>
					setStroke(strokeForWeight(typeof v === 'number' ? v : v[0]))}
				min={250}
				max={450}
				step={50}
				label="Font-weight"
			/>
		</div>
	</div>
</div>
