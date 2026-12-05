<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ 033f95e7 (CardHeader) -->
<script lang="ts">
	// ── CardHeader ───────────────────────────────────────────
	// shadcn's header grid: title + description stack, with CardAction pinned to
	// the top-right column. In an inline card it becomes the flexible text column
	// between the leading media and trailing footer.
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
	data-slot="card-header"
	class={cn(
		'grid auto-rows-min items-start gap-1 has-data-[slot=card-action]:grid-cols-[1fr_auto]',
		inlineImage
			? 'min-w-0'
			: card.orientation === 'inline'
				? cn('min-w-0 flex-1', compact ? 'py-2.5' : 'py-3.5')
				: compact
					? 'px-3 pt-3'
					: 'px-4 pt-4',
		className,
	)}
	{...props}
>
	{@render children?.()}
</div>
