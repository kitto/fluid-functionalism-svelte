<!-- Ported from mickadesign/fluid-functionalism registry/base/accordion.tsx @ 033f95e7 (Accordion) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { Accordion as AccordionPrimitive } from '@mattpilott/base-ui-svelte/accordion';
	import { cn } from '#lib/utils.js';
	import { omit } from '#lib/omit.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { setStandaloneOpenContext, type AccordionProps } from './accordion.js';

	let {
		children,
		type = 'single',
		collapsible = true,
		defaultValue,
		value = $bindable(),
		onValueChange,
		size,
		class: className,
		ref = $bindable(null),
		...props
	}: AccordionProps = $props();

	// svelte-ignore state_referenced_locally
	void collapsible; // Base UI's single-mode is always collapsible.

	// svelte-ignore state_referenced_locally
	let internalSingleValue = $state<string>(
		type === 'single' ? ((defaultValue as string) ?? '') : '',
	);
	// svelte-ignore state_referenced_locally
	let internalMultipleValue = $state<string[]>(
		type === 'multiple' ? ((defaultValue as string[]) ?? []) : [],
	);

	// Svelte: `value` takes the change too, so a parent that binds it gets it; an unbound `value`
	// is overridden locally, as every bindable prop here.
	const handleSingleChange = (v: string) => {
		value = v;
		if (onValueChange) (onValueChange as (v: string) => void)(v);
		else internalSingleValue = v;
	};

	const handleMultipleChange = (v: string[]) => {
		value = v;
		if (onValueChange) (onValueChange as (v: string[]) => void)(v);
		else internalMultipleValue = v;
	};

	const baseValue: string[] = $derived.by(() => {
		if (type === 'multiple') return (value as string[] | undefined) ?? internalMultipleValue;
		const v = (value as string | undefined) ?? internalSingleValue;
		return v ? [v] : [];
	});

	const openValues = $derived(new Set<string>(baseValue));

	setStandaloneOpenContext({
		get openValues() {
			return openValues;
		},
	});

	const baseOnValueChange = (next: string[]) => {
		if (type === 'multiple') handleMultipleChange(next);
		else handleSingleChange(next[0] ?? '');
	};
</script>

{#snippet root()}
	<AccordionPrimitive.Root
		value={baseValue}
		onValueChange={baseOnValueChange}
		multiple={type === 'multiple'}
	>
		{#snippet render(rootProps)}
			{@const restRoot = omit(rootProps as HTMLAttributes<HTMLDivElement>, ['style', 'children'])}
			<div
				{...restRoot}
				bind:this={ref}
				class={cn('w-72 max-w-full flex flex-col gap-0.5', className)}
				{...props}
			>
				{@render children()}
			</div>
		{/snippet}
	</AccordionPrimitive.Root>
{/snippet}

<!-- A size prop pins every row to one ladder step. -->
{#if size}
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
