<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ d26eb157 (CardImage) -->
<script lang="ts">
	// Svelte: CardImage's <img>, drawn by CardImage in place or by an inline Card ahead of its
	// text column.
	import { cn } from '#lib/utils.js';
	import type { CardImageProps, CardOrientation } from './card.svelte.js';

	let {
		src,
		alt,
		class: className,
		orientation,
	}: CardImageProps & { orientation: CardOrientation } = $props();
</script>

<!-- The image keeps a fixed 2px corner radius in every state — stacked or
     inline, framed or borderless — rather than inheriting a frame's larger
     clip. The inset outline paints over the edge pixels, so it neither
     changes this geometry nor disappears when a pale image meets the page.
     (A framed tile still clips the surrounding surface as before.) -->
<img
	{src}
	alt={alt ?? ''}
	data-slot="card-image"
	class={cn(
		'object-cover rounded-[2px] outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10',
		orientation === 'inline' ? 'size-40 shrink-0' : 'w-full aspect-[16/9]',
		className,
	)}
/>
