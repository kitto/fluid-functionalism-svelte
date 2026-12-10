<!-- Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ d26eb157 (FieldContent) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { FieldPartProps } from './field.js';

	let { class: className, ref = $bindable(null), children, ...props }: FieldPartProps = $props();
</script>

<div
	bind:this={ref}
	data-slot="field-content"
	class={cn('flex min-w-0 flex-1 flex-col gap-1', className)}
	{...props}
>
	{@render children?.()}
</div>
