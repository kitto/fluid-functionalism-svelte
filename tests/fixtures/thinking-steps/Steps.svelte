<script lang="ts">
	import {
		ThinkingSteps,
		ThinkingStepsHeader,
		ThinkingStepsContent,
		ThinkingStep,
		ThinkingStepDetails,
		type StepStatus,
	} from '#lib/components/ui/thinking-steps/index.js';

	let {
		open = $bindable(),
		defaultOpen,
		running,
		size,
		status = 'complete',
		href,
		header,
		onOpenChange,
	}: {
		open?: boolean;
		defaultOpen?: boolean;
		running?: boolean;
		size?: 'default' | 'compact';
		status?: StepStatus;
		href?: string;
		header?: string;
		onOpenChange?: (open: boolean) => void;
	} = $props();
</script>

<ThinkingSteps bind:open {defaultOpen} {running} {size} {onOpenChange} data-testid="root">
	{#if header}
		<ThinkingStepsHeader meta="12s">{header}</ThinkingStepsHeader>
	{:else}
		<ThinkingStepsHeader />
	{/if}
	<ThinkingStepsContent data-testid="content">
		<ThinkingStep icon="search" label="Searched the web" meta={3} />
		<ThinkingStep icon="globe" label="Read the docs" {status} {href}>
			<ThinkingStepDetails summary="Explored 2 files" details={['Read a.ts', 'Read b.ts']} />
		</ThinkingStep>
		<ThinkingStep icon="check" label="Done" isLast>
			{#snippet meta()}<b data-testid="meta-snippet">0.4s</b>{/snippet}
		</ThinkingStep>
	</ThinkingStepsContent>
</ThinkingSteps>
