<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ 6c7bfa59 (CardImage) -->
<script lang="ts">
	// ── CardImage ────────────────────────────────────────────
	// FF addition: the prominent, full-bleed image (distinct from a small logo).
	// Stacked → a top banner; inline → a full-height leading image on the left that
	// bleeds past the card's left inset to sit flush against the edge.
	import { untrack } from 'svelte';
	import CardImageElement from './card-image-element.svelte';
	import { useCardContext, type CardImageProps } from './card.svelte.js';

	let { src, alt, class: className }: CardImageProps = $props();

	const card = useCardContext();
	// Svelte: tells the card it holds an image, for upstream's scan of its children. An inline
	// card draws the image itself, ahead of its text column.
	const remove = untrack(() => card.addImage?.(() => ({ src, alt, class: className })));
	$effect(() => () => remove?.());
	const drawnByCard = $derived(!!card.addImage && card.orientation === 'inline');
</script>

{#if !drawnByCard}
	<CardImageElement {src} {alt} class={className} orientation={card.orientation} />
{/if}
