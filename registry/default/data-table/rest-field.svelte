<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (RestField) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';

	/** A stand-in's field: the borderless Combobox field's box (its height,
	 *  its inset), with nothing in it but what shows at rest. */
	let {
		compact,
		class: className,
		children,
	}: { compact: boolean; class?: string; children: Snippet } = $props();

	const sizeClasses = useSize();
</script>

<div
	class={cn(
		'flex w-full min-w-0 cursor-text items-center',
		sizeClasses.control,
		compact ? 'px-2' : 'px-2.5',
		className,
	)}
>
	{@render children()}
</div>
