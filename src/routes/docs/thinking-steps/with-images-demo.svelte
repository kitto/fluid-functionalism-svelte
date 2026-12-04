<!-- Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ 6c7bfa59 (WithImagesDemo) -->
<script lang="ts">
	import {
		ThinkingSteps,
		ThinkingStepsHeader,
		ThinkingStepsContent,
		ThinkingStep,
		ThinkingStepImage,
	} from '#lib/components/ui/thinking-steps/index.js';
	import { statusAt, useSequencedSteps, type DemoProps } from './demos.svelte.js';
	import { SAMPLE_IMAGE } from './art.js';

	let { playing, onFinished, onResetRef }: DemoProps = $props();

	const TOTAL = 5;
	const delays = [400, 1800, 3400, 5000, 6000];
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
		<ThinkingStepsHeader>Vision Agent</ThinkingStepsHeader>
		<ThinkingStepsContent>
			<ThinkingStep
				icon="search"
				label="Searching for reference"
				status={getStatus(0)}
				isLast={visibleSteps <= 1}
			/>
			<ThinkingStep
				icon="image"
				label="Found screenshot"
				status={getStatus(1)}
				isLast={visibleSteps <= 2}
			>
				{#if steps.fired > 2}
					<ThinkingStepImage src={SAMPLE_IMAGE} caption="Homepage screenshot" />
				{/if}
			</ThinkingStep>
			<ThinkingStep
				icon="brain"
				label="Analyzing layout"
				description="Inspecting spacing, typography scale, and color usage."
				status={getStatus(2)}
				isLast={visibleSteps <= 3}
			/>
			<ThinkingStep icon="check" label="Analysis complete" status={getStatus(3)} isLast />
		</ThinkingStepsContent>
	</ThinkingSteps>
{/key}
