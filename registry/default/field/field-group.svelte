<!-- Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ 033f95e7 (FieldGroup) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { FieldPartProps } from './field.js';

	let { class: className, ref = $bindable(null), children, ...props }: FieldPartProps = $props();
</script>

<!-- The container query lets `orientation="responsive"` fields switch
     to a row once the group is wide enough, whatever the viewport.
     12px between fields, InputGroup's step: three times the 4px inside a
     field, so each label reads with its own control. -->
<div
	bind:this={ref}
	data-slot="field-group"
	class={cn('@container/field-group flex w-full flex-col gap-3', className)}
	{...props}
>
	{@render children?.()}
</div>
