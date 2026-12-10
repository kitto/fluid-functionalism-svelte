<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ d26eb157 (SidebarInput) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { SidebarInputProps } from './sidebar-core.svelte.js';

	let {
		class: className,
		ref = $bindable(null),
		value = $bindable(),
		...props
	}: SidebarInputProps = $props();
	const shape = useShape();
	const size = useSize();
</script>

<input
	bind:this={ref}
	bind:value
	data-sidebar="input"
	class={cn(
		// Mirrors the InputGroup field ladder: transparent at rest,
		// muted fill + border ring on hover, card fill when focused.
		'w-full bg-transparent px-3 text-foreground placeholder:text-muted-foreground outline-none',
		'ring-1 ring-transparent transition-[background-color,box-shadow] duration-80',
		'hover:bg-muted/50 hover:ring-border',
		'focus:bg-card focus:ring-border',
		'focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
		size.variant === 'compact' ? 'h-7' : 'h-8',
		size.field,
		shape.input,
		className,
	)}
	{...props}
/>
