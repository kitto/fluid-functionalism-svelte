<!-- Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ 6c7bfa59 (ComboboxEmpty) -->
<script lang="ts">
	import { Combobox as ComboboxPrimitive } from '@mattpilott/base-ui-svelte/combobox';
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useComboboxContext, type ComboboxEmptyProps } from './combobox.js';

	let {
		class: className,
		children,
		allSelected,
		ref = $bindable(null),
		...props
	}: ComboboxEmptyProps = $props();

	const sizeClasses = useSize();
	const ctx = useComboboxContext();
</script>

<!-- Base UI keeps this element mounted (it is a live region) and only
     renders the children while the list is empty — so the padding is
     gated on having content. -->
<ComboboxPrimitive.Empty
	bind:ref
	class={cn(
		'my-auto px-3 text-center text-muted-foreground [&:not(:empty)]:py-6',
		sizeClasses.text,
		className,
	)}
	{...props as Record<string, unknown>}
>
	{#if ctx.allSelected && allSelected !== undefined}
		{#if typeof allSelected === 'string'}{allSelected}{:else}{@render allSelected()}{/if}
	{:else}
		{@render children?.()}
	{/if}
</ComboboxPrimitive.Empty>
