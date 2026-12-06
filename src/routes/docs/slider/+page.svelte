<!-- Ported from mickadesign/fluid-functionalism app/docs/slider/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. Upstream's page draws the Radix flavor; this one draws
	// the Base UI flavor, the only one ported.
	import { Slider } from '#lib/components/ui/slider/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { sliderProps } from '#lib/docs/api/slider.js';
	import {
		basicCode,
		comfortableBasicCode,
		comfortableDisabledCode,
		comfortableFormatCode,
		comfortableScrubberCode,
		disabledCode,
		formatCode,
		nonUniformCode,
		rangeCode,
		stepsCode,
		valueDisplayCode,
	} from './code.js';

	const qualityLabels = ['Off', 'Low', 'Medium', 'High', 'Ultra'];

	let basic = $state(25);
	let range = $state<[number, number]>([25, 75]);
	let stepped = $state(50);
	let stepped10 = $state(50);
	let rating = $state(0.7);
	let left = $state(40);
	let right = $state(60);
	let tooltip = $state(50);
	let formatted = $state(75);

	let roundness = $state(2);
	let volume = $state(50);
	let quality = $state(2);
</script>

<svelte:head>
	<title>Slider · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Slider"
	slug="slider"
	description="One slider, two ladder steps: the default step's pip/scrubber design, and the compact step's dense design with track fill, range mode, and value display."
>
	<!-- ------------------------------------------------------------------ -->
	<!-- Compact                                                              -->
	<!-- ------------------------------------------------------------------ -->

	<DocSection title="Compact">
		<ComponentPreview code={basicCode}>
			<div class="w-72">
				<Slider size="compact" bind:value={basic} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Range">
		<ComponentPreview code={rangeCode}>
			<div class="w-72">
				<Slider bind:value={range} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Steps">
		<ComponentPreview code={stepsCode}>
			<div class="w-72">
				<Slider bind:value={stepped} step={25} showSteps />
				<Slider bind:value={stepped10} step={10} showSteps />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Non-uniform Steps">
		<ComponentPreview code={nonUniformCode}>
			<div class="w-72">
				<Slider
					bind:value={rating}
					steps={[0.1, 0.5, 0.7, 1.1, 1.3]}
					showSteps
					label="Rating"
					formatValue={(v) => `${v} A`}
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Value Display">
		<ComponentPreview code={valueDisplayCode}>
			<div class="flex flex-col gap-6 w-72">
				<Slider bind:value={left} valuePosition="left" label="Volume" />
				<Slider bind:value={right} valuePosition="right" label="Volume" />
				<Slider bind:value={tooltip} valuePosition="tooltip" />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Format">
		<ComponentPreview code={formatCode}>
			<div class="w-72">
				<Slider
					size="compact"
					bind:value={formatted}
					formatValue={(v) => `${v}%`}
					label="Opacity"
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Disabled">
		<ComponentPreview code={disabledCode}>
			<div class="w-72">
				<Slider size="compact" value={50} onChange={() => {}} disabled />
			</div>
		</ComponentPreview>
	</DocSection>

	<!-- ------------------------------------------------------------------ -->
	<!-- Comfortable                                                          -->
	<!-- ------------------------------------------------------------------ -->

	<DocSection title="Default">
		<ComponentPreview code={comfortableBasicCode}>
			<div class="w-72">
				<Slider size="default" label="Roundness" bind:value={roundness} min={0} max={4} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Default — Scrubber">
		<ComponentPreview code={comfortableScrubberCode}>
			<div class="w-72">
				<Slider
					size="default"
					variant="scrubber"
					label="Volume"
					bind:value={volume}
					min={0}
					max={100}
					formatValue={(v) => `${v}%`}
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Default — Format">
		<ComponentPreview code={comfortableFormatCode}>
			<div class="w-72">
				<Slider
					size="default"
					label="Quality"
					bind:value={quality}
					min={0}
					max={4}
					formatValue={(v) => qualityLabels[v]}
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Default — Disabled">
		<ComponentPreview code={comfortableDisabledCode}>
			<div class="w-72">
				<Slider
					size="default"
					label="Roundness"
					value={2}
					onChange={() => {}}
					min={0}
					max={4}
					disabled
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<!-- ------------------------------------------------------------------ -->
	<!-- API Reference                                                        -->
	<!-- ------------------------------------------------------------------ -->

	<DocSection title="API Reference">
		<p class="text-site-body text-muted-foreground mb-3">
			One component: the default step renders the pip/scrubber design, the compact step the dense
			one. Compact-only props (an array value, steps, showSteps, showValue, valuePosition, track
			styling) always render the compact design so no capability is lost.
		</p>
		<PropsTable props={sliderProps} />
	</DocSection>
</DocPage>
