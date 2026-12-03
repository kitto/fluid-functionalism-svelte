<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ 6c7bfa59 (CardDescription) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import type { CardPartProps } from './card.svelte.js';

	let {
		class: className,
		ref = $bindable(null),
		children,
		...props
	}: CardPartProps<HTMLParagraphElement> = $props();

	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
</script>

<p
	bind:this={ref}
	data-slot="card-description"
	class={cn(
		'text-muted-foreground',
		typeClass('subtitle', compact ? 'compact' : 'default'),
		className,
	)}
	{...props}
>
	{@render children?.()}
</p>
