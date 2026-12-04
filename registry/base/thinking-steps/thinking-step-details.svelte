<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 6c7bfa59 (ThinkingStepDetails) -->
<script lang="ts">
	import { Collapsible } from '@mattpilott/base-ui-svelte/collapsible';
	import { cn } from '#lib/utils.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import TriggerRow from './trigger-row.svelte';
	import CollapsePanel from './collapse-panel.svelte';
	import type { ThinkingStepDetailsProps } from './thinking-steps.js';

	let {
		summary,
		details,
		defaultOpen = false,
		children,
		class: className,
	}: ThinkingStepDetailsProps = $props();

	const sizeClasses = useSize();
	const compactStep = $derived(sizeClasses.variant === 'compact');
	// svelte-ignore state_referenced_locally
	let open = $state(defaultOpen);
</script>

<Collapsible.Root
	{open}
	onOpenChange={(next: boolean) => (open = next)}
	class={cn('mt-1 -ml-3', className)}
>
	<TriggerRow {open} class="py-1 px-3 gap-1.5">
		{summary}
	</TriggerRow>
	<CollapsePanel {open}>
		<div class="flex flex-col gap-0.5 pt-0.5">
			{#each details ?? [] as item, i (i)}
				<span
					class={cn(
						'text-muted-foreground',
						typeClass('caption', compactStep ? 'compact' : 'default'),
					)}
				>
					{item}
				</span>
			{/each}
			{@render children?.()}
		</div>
	</CollapsePanel>
</Collapsible.Root>
