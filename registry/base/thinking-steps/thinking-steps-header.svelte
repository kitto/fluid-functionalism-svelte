<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ d26eb157 (ThinkingStepsHeader) -->
<script lang="ts">
	import TriggerRow from './trigger-row.svelte';
	import { useThinkingSteps, type ThinkingStepsHeaderProps } from './thinking-steps.js';

	let {
		children,
		meta,
		class: className,
		ref = $bindable(null),
		...props
	}: ThinkingStepsHeaderProps = $props();

	const root = useThinkingSteps();
</script>

<TriggerRow bind:ref open={root.open} running={root.running} {meta} class={className} {...props}>
	{#if children}{@render children()}{:else}Thinking{/if}
</TriggerRow>
