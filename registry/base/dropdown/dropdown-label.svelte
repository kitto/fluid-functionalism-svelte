<!-- Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ d26eb157 (DropdownLabel) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { typeClass, useSize } from '#lib/size-context/index.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: HTMLAttributes<HTMLDivElement> & { ref?: HTMLDivElement | null } = $props();

	// Group labels are the caption role of the type scale — see /docs/sizes.
	const size = useSize();
	const compact = $derived(size.variant === 'compact');
</script>

<div
	bind:this={ref}
	class={cn(
		'px-2 py-1.5 shrink-0 text-muted-foreground',
		typeClass('caption', compact ? 'compact' : 'default'),
		className,
	)}
	{...props}
>
	{@render children?.()}
</div>
