<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ d26eb157 (ElevationStackDemo) -->
<script lang="ts">
	// Elevation stack — stepped slider walks up the surface ladder, nesting
	// one Elevated layer per level (like the Elevated demo, but interactive).
	import { useShape } from '#lib/shape-context/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import DarkPreview from './dark-preview.svelte';
	import ElevationStack from './elevation-stack.svelte';
	import { demoRadius } from './surfaces.js';
	import { ELEVATION_STACK_CODE } from './code.js';

	const shape = useShape();
	const panel = $derived(demoRadius(shape.variant).panel);
	let range = $state<[number, number]>([1, 4]);
	const [low, high] = $derived(range);
	let hovered = $state<number | null>(null);
</script>

<DarkPreview code={ELEVATION_STACK_CODE} padding="compact">
	<div class="dark w-full flex flex-col gap-6">
		<!-- The stage reserves the full 1→8 height (an invisible ghost stack),
		     so the preview stays at its max size as you drag — no resizing. -->
		<div class="relative w-full max-w-[520px] mx-auto">
			<div class="invisible pointer-events-none" aria-hidden="true">
				<ElevationStack low={1} high={8} {panel} />
			</div>
			<div
				role="presentation"
				class="absolute inset-0 flex flex-col items-center justify-center"
				onpointerover={(e) => {
					const surface = (e.target as HTMLElement).closest<HTMLElement>('[data-surface]');
					hovered = surface ? Number(surface.dataset.surface) : null;
				}}
				onpointerleave={() => (hovered = null)}
			>
				<ElevationStack {low} {high} {panel} {hovered} />
			</div>
		</div>
		<div class="w-full max-w-[520px] mx-auto px-1 pb-2">
			<Slider
				value={range}
				min={1}
				max={8}
				step={1}
				showSteps
				onChange={(v) => (range = v as [number, number])}
			/>
		</div>
	</div>
</DarkPreview>
