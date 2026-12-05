<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ 033f95e7 (CardTitle) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { useCardContext, type CardPartProps } from './card.svelte.js';

	let {
		class: className,
		ref = $bindable(null),
		children,
		...props
	}: CardPartProps<HTMLSpanElement> = $props();

	const card = useCardContext();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	// Inline rows trim the title to cap height so it centres tightly against
	// the media/actions; stacked cards keep the natural line box.
	const trim = $derived(card.orientation === 'inline' ? '[text-box:trim-both_cap_alphabetic]' : '');
</script>

<!-- Ghost-span pattern: an invisible semibold copy reserves the width so the
     resting→active weight animation never reflows the row.

     Truncation support: a consumer's `truncate` lands on this grid, whose
     text-overflow can't ellipsize (only a block's own line boxes can — grid
     children just clip). The nowrap it sets inherits into the cell spans,
     so giving those spans overflow-hidden + ellipsis renders the … there
     instead; minmax(0,1fr) clamps the implicit track to the clipped grid's
     width so the ellipsis falls inside the visible box. All of it is inert
     while titles wrap normally. -->
<span
	bind:this={ref}
	data-slot="card-title"
	class={cn(
		'inline-grid grid-cols-[minmax(0,1fr)]',
		typeClass('subtitle', compact ? 'compact' : 'default'),
		className,
	)}
	{...props}
>
	<span
		class={cn('col-start-1 row-start-1 invisible min-w-0 overflow-x-clip text-ellipsis', trim)}
		style:font-variation-settings={fontWeights.semibold}
		aria-hidden="true"
	>
		{@render children?.()}
	</span>
	<!-- normal → semibold on emphasis, matching nav-item / menu-item /
	     table (the opsz-paired tokens keep the advance width ~constant). -->
	<span
		class={cn(
			'col-start-1 row-start-1 min-w-0 overflow-x-clip text-ellipsis text-foreground transition-[font-variation-settings] duration-80',
			trim,
		)}
		style:font-variation-settings={card.emphasized ? fontWeights.semibold : fontWeights.normal}
	>
		{@render children?.()}
	</span>
</span>
