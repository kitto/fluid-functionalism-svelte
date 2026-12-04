<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (ThinkingStepsPreview) -->
<script lang="ts">
	import {
		ThinkingSteps,
		ThinkingStepsHeader,
		ThinkingStepsContent,
		ThinkingStep,
		ThinkingStepDetails,
		ThinkingStepSources,
		ThinkingStepSource,
	} from '#lib/components/ui/thinking-steps/index.js';
</script>

<div class="w-full max-w-[380px]">
	<ThinkingSteps defaultOpen>
		<ThinkingStepsHeader>Research Agent</ThinkingStepsHeader>
		<ThinkingStepsContent>
			<ThinkingStep status="complete" icon="search" label="Searching profiles">
				<ThinkingStepSources>
					<ThinkingStepSource>x.com</ThinkingStepSource>
					<ThinkingStepSource>github.com</ThinkingStepSource>
				</ThinkingStepSources>
			</ThinkingStep>
			<ThinkingStep status="complete" icon="globe" label="Reading portfolio">
				<ThinkingStepDetails
					summary="Explored 4 pages"
					details={[
						'Read about.html',
						'Read projects.html',
						'Read resume.pdf',
						'Read contact.html',
					]}
				/>
			</ThinkingStep>
			<ThinkingStep status="complete" icon="search" label="Searching recent work">
				<ThinkingStepSources>
					<ThinkingStepSource>figma.com</ThinkingStepSource>
					<ThinkingStepSource>behance.net</ThinkingStepSource>
				</ThinkingStepSources>
			</ThinkingStep>
			<ThinkingStep
				status="active"
				icon="brain"
				label="Analyzing results"
				description="Compiling findings into a summary."
				isLast
			/>
		</ThinkingStepsContent>
	</ThinkingSteps>
</div>
