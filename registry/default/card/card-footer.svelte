<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ d26eb157 (CardFooter) -->
<script lang="ts">
	// ── CardFooter ───────────────────────────────────────────
	// Actions row. Rises above the stretched overlay (z-30) so buttons stay
	// clickable. In an inline card it becomes the trailing, right-aligned slot.
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useCardContext, type CardPartProps } from './card.svelte.js';

	let { class: className, ref = $bindable(null), children, ...props }: CardPartProps = $props();

	const card = useCardContext();
	const inlineImage = $derived(card.orientation === 'inline' && card.hasImage);
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
</script>

<div
	bind:this={ref}
	data-slot="card-footer"
	class={cn(
		'relative z-30 flex items-center gap-1',
		inlineImage
			? // Under the text, left-aligned in natural order (the inline
				// wrapper owns the spacing).
				'flex-wrap'
			: card.orientation === 'inline'
				? cn('shrink-0 ml-auto', compact ? 'pr-3' : 'pr-4')
				: cn('flex-wrap', compact ? 'px-3 pt-2.5' : 'px-4 pt-3'),
		className,
	)}
	{...props}
>
	{@render children?.()}
</div>
