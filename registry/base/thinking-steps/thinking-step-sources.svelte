<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 6c7bfa59 (ThinkingStepSources) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { ThinkingStepSourcesProps } from './thinking-steps.js';

	let {
		children,
		class: className,
		ref = $bindable(null),
		...props
	}: ThinkingStepSourcesProps = $props();
</script>

<div bind:this={ref} class={cn('flex flex-wrap gap-1.5 mt-1', className)} {...props}>
	{@render children()}
</div>
