<!-- Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ d26eb157 (StreamingDemo) -->
<script lang="ts">
	import {
		ThinkingSteps,
		ThinkingStepsHeader,
		ThinkingStepsContent,
		ThinkingStep,
		ThinkingStepSources,
		ThinkingStepSource,
	} from '#lib/components/ui/thinking-steps/index.js';
	import { statusAt, useSequencedSteps, type DemoProps } from './demos.svelte.js';

	let { playing, onFinished, onResetRef }: DemoProps = $props();

	const TOTAL = 5; // 4 steps + 1 completion marker
	const delays = [400, 1800, 3200, 4200, 5200];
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
		<ThinkingStepsHeader />
		<ThinkingStepsContent>
			<ThinkingStep
				icon="search"
				label="Searching for micka.design"
				status={getStatus(0)}
				isLast={visibleSteps <= 1}
			>
				{#if steps.fired > 1}
					<ThinkingStepSources>
						<ThinkingStepSource delay={0.05}>x.com</ThinkingStepSource>
						<ThinkingStepSource delay={0.1}>google.com</ThinkingStepSource>
						<ThinkingStepSource delay={0.15}>github.com</ThinkingStepSource>
					</ThinkingStepSources>
				{/if}
			</ThinkingStep>
			<ThinkingStep
				icon="globe"
				label="Reading sources"
				status={getStatus(1)}
				isLast={visibleSteps <= 2}
			/>
			<ThinkingStep
				icon="brain"
				label="Analyzing portfolio"
				status={getStatus(2)}
				isLast={visibleSteps <= 3}
			/>
			<ThinkingStep icon="check" label="Complete" status={getStatus(3)} isLast />
		</ThinkingStepsContent>
	</ThinkingSteps>
{/key}
