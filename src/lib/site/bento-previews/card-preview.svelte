<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (CardPreview) -->
<script lang="ts">
	import {
		Card,
		CardGroup,
		CardHeader,
		CardTitle,
		CardMedia,
	} from '#lib/components/ui/card/index.js';
	import { useCardArt } from '#lib/docs/card-art.svelte.js';

	// The Card page's logo art, in the visitor's accent.
	const art = useCardArt();
	const items = ['Fluid motion', 'Accessible', 'Yours to theme', 'Fluid hover'];
	// A medium tile: 4 compact inline rows (avatar and title) under one fluid
	// hover, divided by hairlines. The descriptions stay on the docs page:
	// with them the 4 rows outgrow the tile's stage.
</script>

<div class="w-full max-w-[520px]">
	<CardGroup orientation="inline" fluidHover>
		{#each items as title (title)}
			<!-- 4 rows must share a 300px tile row with the stage padding and
			     the footer: 52px rows instead of the compact row's 60px minimum. -->
			<Card label={title} size="compact" class="min-h-[52px] py-1.5" onclick={() => {}}>
				<CardMedia logo={art.thumb} size={28} />
				<CardHeader>
					<CardTitle>{title}</CardTitle>
				</CardHeader>
			</Card>
		{/each}
	</CardGroup>
</div>
