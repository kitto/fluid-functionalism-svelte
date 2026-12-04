<!-- Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ 6c7bfa59 (FullDemo) -->
<script lang="ts">
	import {
		ThinkingSteps,
		ThinkingStepsHeader,
		ThinkingStepsContent,
		ThinkingStep,
		ThinkingStepDetails,
		ThinkingStepSources,
		ThinkingStepSource,
		ThinkingStepImage,
	} from '#lib/components/ui/thinking-steps/index.js';
	import { statusAt, useSequencedSteps, type DemoProps } from './demos.svelte.js';
	import { SAMPLE_IMAGE } from './art.js';

	let { playing, onFinished, onResetRef }: DemoProps = $props();

	const TOTAL = 7;
	const delays = [400, 1600, 2800, 3800, 5000, 6200, 7200];
	const steps = useSequencedSteps(
		delays,
		() => playing,
		() => onFinished(),
	);
	let open = $state(true);
	let key = $state(0);

	// svelte-ignore state_referenced_locally
	onResetRef.current = () => {
		steps.reset();
		open = true;
		key += 1;
	};

	const visibleSteps = $derived(steps.fired);
	const getStatus = (i: number) => statusAt(steps.fired, TOTAL, i);
</script>

{#key key}
	<ThinkingSteps bind:open>
		<ThinkingStepsHeader>Research Agent</ThinkingStepsHeader>
		<ThinkingStepsContent>
			<ThinkingStep
				icon="search"
				label="Searching for profiles"
				status={getStatus(0)}
				isLast={visibleSteps <= 1}
			>
				{#if steps.fired > 1}
					<ThinkingStepSources>
						<ThinkingStepSource delay={0.05}>x.com</ThinkingStepSource>
						<ThinkingStepSource delay={0.1}>instagram.com</ThinkingStepSource>
						<ThinkingStepSource delay={0.15}>github.com</ThinkingStepSource>
					</ThinkingStepSources>
				{/if}
			</ThinkingStep>
			<ThinkingStep
				icon="image"
				label="Found profile photo"
				description="micka.design profile from x.com"
				status={getStatus(1)}
				isLast={visibleSteps <= 2}
			>
				{#if steps.fired > 2}
					<ThinkingStepImage src={SAMPLE_IMAGE} caption="Profile card" />
				{/if}
			</ThinkingStep>
			<ThinkingStep
				icon="globe"
				label="Reading portfolio"
				status={getStatus(2)}
				isLast={visibleSteps <= 3}
			>
				{#if steps.fired > 3}
					<ThinkingStepDetails
						summary="Explored 4 pages"
						details={[
							'Read about.html',
							'Read projects.html',
							'Read resume.pdf',
							'Read contact.html',
						]}
					/>
				{/if}
			</ThinkingStep>
			<ThinkingStep
				icon="search"
				label="Searching for recent work"
				status={getStatus(3)}
				isLast={visibleSteps <= 4}
			>
				{#if steps.fired > 4}
					<ThinkingStepSources>
						<ThinkingStepSource delay={0.05}>figma.com</ThinkingStepSource>
						<ThinkingStepSource delay={0.1}>behance.net</ThinkingStepSource>
						<ThinkingStepSource delay={0.15}>google.com</ThinkingStepSource>
					</ThinkingStepSources>
				{/if}
			</ThinkingStep>
			<ThinkingStep
				icon="brain"
				label="Analyzing results"
				description="Compiling findings into a summary."
				status={getStatus(4)}
				isLast={visibleSteps <= 5}
			/>
			<ThinkingStep icon="check" label="Research complete" status={getStatus(5)} isLast />
		</ThinkingStepsContent>
	</ThinkingSteps>
{/key}
