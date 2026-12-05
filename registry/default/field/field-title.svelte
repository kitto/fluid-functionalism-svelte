<!-- Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ 033f95e7 (FieldTitle) -->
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
	data-slot="field-title"
	class={cn(sizeClasses.type.body, 'text-foreground', className)}
	style:font-variation-settings={fontWeights.normal}
	{...props}
>
	{@render children?.()}
</div>
