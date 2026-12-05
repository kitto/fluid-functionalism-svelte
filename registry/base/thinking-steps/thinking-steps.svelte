<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 033f95e7 (ThinkingSteps) -->
<script lang="ts">
	import { Collapsible } from '@mattpilott/base-ui-svelte/collapsible';
	import { cn } from '#lib/utils.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { setThinkingStepsContext, type ThinkingStepsProps } from './thinking-steps.js';

	let {
		size,
		defaultOpen = true,
		open = $bindable(),
		onOpenChange,
		running,
		children,
		class: className,
		ref = $bindable(null),
		...props
	}: ThinkingStepsProps = $props();

	// Always drive Base UI as controlled so the header/panel can read the
	// open state (chevron rotation, framer enter/exit) from context.
	// The reader's own toggle, null until they make one. It wins over
	// `running`, which wins over `defaultOpen`: decided on every render, so
	// a `running` that only becomes defined later is still followed.
	let internalOpen = $state<boolean | null>(null);
	const isOpen = $derived(open ?? internalOpen ?? running ?? defaultOpen);

	setThinkingStepsContext({
		get open() {
			return isOpen;
		},
		get running() {
			return running ?? false;
		},
	});
</script>

{#snippet root()}
	<Collapsible.Root
		bind:ref
		open={isOpen}
		onOpenChange={(next: boolean) => {
			if (open === undefined) internalOpen = next;
			// Svelte: `open` takes the change too, so a parent that binds it gets it; an unbound
			// `open` is overridden locally, as every bindable prop here.
			else open = next;
			onOpenChange?.(next);
		}}
		class={cn('w-80 max-w-full', className)}
		{...props}
	>
		{@render children()}
	</Collapsible.Root>
{/snippet}

<!-- A size prop pins every row inside to one ladder step. -->
{#if size}
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
