<!-- Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ 033f95e7 (FieldLegend) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { FieldLegendProps } from './field.js';

	let {
		class: className,
		variant = 'legend',
		ref = $bindable(null),
		children,
		...props
	}: FieldLegendProps = $props();

	const sizeClasses = useSize();
</script>

<legend
	bind:this={ref}
	data-slot="field-legend"
	data-variant={variant}
	class={cn(
		'mb-1 p-0',
		variant === 'legend'
			? cn(sizeClasses.type.subtitle, 'text-foreground')
			: cn(sizeClasses.type.body, 'text-muted-foreground'),
		className,
	)}
	style:font-variation-settings={variant === 'legend' ? fontWeights.semibold : fontWeights.normal}
	{...props}
>
	{@render children?.()}
</legend>
