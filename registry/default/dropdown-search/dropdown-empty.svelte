<!-- Ported from mickadesign/fluid-functionalism registry/default/dropdown-search.tsx @ 033f95e7 (DropdownEmpty) -->
<script lang="ts">
	// The "no results" row a filtered menu shows instead of items.
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: HTMLAttributes<HTMLDivElement> & { ref?: HTMLDivElement | null } = $props();

	const sizeClasses = useSize();
</script>

<div
	bind:this={ref}
	role="status"
	aria-live="polite"
	class={cn(
		// my-auto centers the message in the height the rows left.
		'my-auto px-2 py-6 text-center text-muted-foreground',
		sizeClasses.text,
		className,
	)}
	{...props}
>
	{@render children?.()}
</div>
