<script lang="ts">
	import {
		ThinkingSteps,
		ThinkingStepsHeader,
		ThinkingStepsContent,
		ThinkingStep,
	} from '#lib/components/ui/thinking-steps/index.js';

	let { onOpenChange }: { onOpenChange?: (open: boolean) => void } = $props();
	let open = $state(true);
</script>

<span data-testid="bound">{open}</span>
<button data-testid="open-it" onclick={() => (open = true)}>open</button>
<ThinkingSteps bind:open {onOpenChange}>
	<ThinkingStepsHeader />
	<ThinkingStepsContent>
		<ThinkingStep label="Done" isLast />
	</ThinkingStepsContent>
</ThinkingSteps>
