<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ d26eb157 (CardContent) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useCardContext, type CardPartProps } from './card.svelte.js';

	let { class: className, ref = $bindable(null), children, ...props }: CardPartProps = $props();

	const card = useCardContext();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
</script>

<div
	bind:this={ref}
	data-slot="card-content"
	class={cn(card.orientation === 'inline' ? '' : compact ? 'px-3 pt-2.5' : 'px-4 pt-3', className)}
	{...props}
>
	{@render children?.()}
</div>
