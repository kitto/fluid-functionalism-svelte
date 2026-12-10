<!-- Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ d26eb157 (DropdownSeparator) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';

	let {
		class: className,
		ref = $bindable(null),
		...props
	}: HTMLAttributes<HTMLDivElement> & { ref?: HTMLDivElement | null } = $props();
</script>

<div
	bind:this={ref}
	role="separator"
	class={cn('my-1 -mx-1 h-px shrink-0 bg-border/60', className)}
	{...props}
></div>
