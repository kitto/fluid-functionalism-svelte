<!-- Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ 6c7bfa59 (FieldSet) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { FieldSetProps } from './field.js';

	let { class: className, ref = $bindable(null), children, ...props }: FieldSetProps = $props();
</script>

<!-- 12px between the legend block and the fields, the same step as
     between fields. -->
<fieldset
	bind:this={ref}
	data-slot="field-set"
	class={cn('m-0 flex min-w-0 flex-col gap-3 border-0 p-0', className)}
	{...props}
>
	{@render children?.()}
</fieldset>
