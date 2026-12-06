<!-- Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ 033f95e7 (FieldDescription) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { FieldPartProps } from './field.js';

	let {
		class: className,
		id,
		ref = $bindable(null),
		children,
		...props
	}: FieldPartProps<HTMLParagraphElement> = $props();

	const sizeClasses = useSize();
	// An id is what Field links into the control's aria-describedby.
	const autoId = $props.id();
</script>

<p
	bind:this={ref}
	id={id ?? autoId}
	data-slot="field-description"
	class={cn(sizeClasses.type.caption, 'text-pretty text-muted-foreground', className)}
	style:font-variation-settings={fontWeights.normal}
	{...props}
>
	{@render children?.()}
</p>
