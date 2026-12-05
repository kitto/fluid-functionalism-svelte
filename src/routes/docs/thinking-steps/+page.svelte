<!-- Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte, and the With Images and Full Example demos show our
	// own picture (art.ts), not upstream's social card.
	import { fontWeights } from '#lib/font-weight.js';
	import {
		ThinkingSteps,
		ThinkingStepsHeader,
		ThinkingStepsContent,
		ThinkingStep,
		ThinkingStepDetails,
	} from '#lib/components/ui/thinking-steps/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import {
		rootProps,
		headerProps,
		stepProps,
		detailsProps,
		sourceProps,
		imageProps,
	} from '#lib/docs/api/thinking-steps.js';
	import AnimatedPreview from './animated-preview.svelte';
	import StreamingDemo from './streaming-demo.svelte';
	import StreamingTextDemo from './streaming-text-demo.svelte';
	import WithImagesDemo from './with-images-demo.svelte';
	import FullDemo from './full-demo.svelte';
	import TraceDemo from './trace-demo.svelte';
	import {
		basicCode,
		minimalCode,
		streamingCode,
		streamingTextCode,
		withImagesCode,
		fullCode,
		traceCode,
	} from './code.js';
</script>

<svelte:head>
	<title>ThinkingSteps · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="ThinkingSteps"
	slug="thinking-steps"
	description="Chain-of-thought reasoning display with collapsible steps, sequential animation, source badges, and image support."
>
	<!-- 1. Basic — static, icons, details -->
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<ThinkingSteps>
				<ThinkingStepsHeader />
				<ThinkingStepsContent>
					<ThinkingStep icon="search" label="Searched the web" />
					<ThinkingStep icon="globe" label="Read 3 sources">
						<ThinkingStepDetails
							summary="Explored 6 files"
							details={[
								'Read accordion.tsx',
								'Read icon-context.tsx',
								'Read badge.tsx',
								'Read use-fluid-hover.ts',
								'Read components.ts',
								'Read postbuild-registry.mjs',
							]}
						/>
					</ThinkingStep>
					<ThinkingStep icon="check" label="Done" isLast />
				</ThinkingStepsContent>
			</ThinkingSteps>
		</ComponentPreview>
	</DocSection>

	<!-- 2. Minimal — two dots, nothing else -->
	<DocSection title="Minimal">
		<p class="text-site-body text-muted-foreground mb-3">
			The simplest usage — two dots with no children or extras.
		</p>
		<ComponentPreview code={minimalCode}>
			<ThinkingSteps>
				<ThinkingStepsHeader />
				<ThinkingStepsContent>
					<ThinkingStep showIcon={false} label="Ran a command" />
					<ThinkingStep showIcon={false} label="Done" isLast />
				</ThinkingStepsContent>
			</ThinkingSteps>
		</ComponentPreview>
	</DocSection>

	<!-- 3. Streaming — icons, sources, sequential animation -->
	<DocSection title="Streaming">
		<p class="text-site-body text-muted-foreground mb-3">
			Steps appear sequentially as they stream in. Active steps show a shimmer effect.
		</p>
		<AnimatedPreview code={streamingCode}>
			{#snippet children(props)}
				<StreamingDemo {...props} />
			{/snippet}
		</AnimatedPreview>
	</DocSection>

	<!-- 4. Streaming Text — dots, long streaming descriptions -->
	<DocSection title="Streaming Text">
		<p class="text-site-body text-muted-foreground mb-3">
			Dots with long descriptions that stream in character by character, simulating LLM output.
		</p>
		<AnimatedPreview code={streamingTextCode}>
			{#snippet children(props)}
				<StreamingTextDemo {...props} />
			{/snippet}
		</AnimatedPreview>
	</DocSection>

	<!-- 5. With Images — ThinkingStepImage in action -->
	<DocSection title="With Images">
		<p class="text-site-body text-muted-foreground mb-3">
			Steps can include inline images with optional captions using ThinkingStepImage.
		</p>
		<AnimatedPreview code={withImagesCode}>
			{#snippet children(props)}
				<WithImagesDemo {...props} />
			{/snippet}
		</AnimatedPreview>
	</DocSection>

	<!-- 6. Full Example — kitchen sink -->
	<DocSection title="Full Example">
		<p class="text-site-body text-muted-foreground mb-3">
			A 6-step research agent combining sources, details, descriptions, images, and a custom header.
		</p>
		<AnimatedPreview code={fullCode}>
			{#snippet children(props)}
				<FullDemo {...props} />
			{/snippet}
		</AnimatedPreview>
	</DocSection>

	<DocSection title="Reasoning, tools and plans">
		<p class="text-site-body text-muted-foreground mb-3">
			The same parts cover an agent's whole trace. <code>running</code> keeps a list open while the
			work goes on, <code>meta</code> adds a duration or a count, <code>href</code> links a source, and
			steps can fail or wait their turn.
		</p>
		<ComponentPreview code={traceCode}>
			<TraceDemo />
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<h3
			class="text-site-subtitle text-foreground mb-2 mt-4"
			style:font-variation-settings={fontWeights.semibold}
		>
			ThinkingSteps
		</h3>
		<PropsTable props={rootProps} />

		<h3
			class="text-site-subtitle text-foreground mb-2 mt-6"
			style:font-variation-settings={fontWeights.semibold}
		>
			ThinkingStepsHeader
		</h3>
		<PropsTable props={headerProps} />

		<h3
			class="text-site-subtitle text-foreground mb-2 mt-6"
			style:font-variation-settings={fontWeights.semibold}
		>
			ThinkingStep
		</h3>
		<PropsTable props={stepProps} />

		<h3
			class="text-site-subtitle text-foreground mb-2 mt-6"
			style:font-variation-settings={fontWeights.semibold}
		>
			ThinkingStepDetails
		</h3>
		<PropsTable props={detailsProps} />

		<h3
			class="text-site-subtitle text-foreground mb-2 mt-6"
			style:font-variation-settings={fontWeights.semibold}
		>
			ThinkingStepSource
		</h3>
		<PropsTable props={sourceProps} />

		<h3
			class="text-site-subtitle text-foreground mb-2 mt-6"
			style:font-variation-settings={fontWeights.semibold}
		>
			ThinkingStepImage
		</h3>
		<PropsTable props={imageProps} />
	</DocSection>
</DocPage>
