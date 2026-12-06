<!-- Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ 033f95e7 (FieldSeparator) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { FieldPartProps } from './field.js';

	let { class: className, ref = $bindable(null), children, ...props }: FieldPartProps = $props();

	const sizeClasses = useSize();
</script>

<div
	bind:this={ref}
	data-slot="field-separator"
	data-content={children ? true : undefined}
	class={cn('relative flex h-5 items-center', className)}
	{...props}
>
	<div aria-hidden="true" class="absolute inset-x-0 top-1/2 h-px bg-border"></div>
	{#if children}
		<!-- The label masks the rule with the page background; pass a
		     className with the surface's own bg when it sits on a card. -->
		<span
			class={cn(
				'relative mx-auto bg-background px-2 text-muted-foreground',
				sizeClasses.type.caption,
			)}
			style:font-variation-settings={fontWeights.normal}
		>
			{@render children()}
		</span>
	{/if}
</div>
