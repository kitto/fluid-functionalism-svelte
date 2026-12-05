<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 033f95e7 (ThinkingStepsContent) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import CollapsePanel from './collapse-panel.svelte';
	import { useThinkingSteps, type ThinkingStepsContentProps } from './thinking-steps.js';

	let {
		children,
		class: className,
		ref = $bindable(null),
		...props
	}: ThinkingStepsContentProps = $props();

	const root = useThinkingSteps();
</script>

<CollapsePanel open={root.open}>
	<div bind:this={ref} class={cn('flex flex-col', className)} {...props}>
		{@render children()}
	</div>
</CollapsePanel>
