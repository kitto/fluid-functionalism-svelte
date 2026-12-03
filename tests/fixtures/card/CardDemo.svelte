<!-- Fixture for tests/card.test.ts: a CardGroup of titled cards. -->
<script lang="ts">
	import {
		Card,
		CardGroup,
		CardHeader,
		CardTitle,
		CardImage,
		CardFooter,
		CardButton,
	} from '#lib/components/ui/card/index.js';

	let {
		titles = ['One', 'Two', 'Three', 'Four'],
		orientation = 'card',
		columns = 1,
		separated = false,
		selected = -1,
		image = false,
		clickable = true,
		nested = false,
		onpick,
	}: {
		titles?: string[];
		orientation?: 'card' | 'inline';
		columns?: number;
		separated?: boolean;
		selected?: number;
		image?: boolean;
		clickable?: boolean;
		/** Puts a card inside the first card. */
		nested?: boolean;
		onpick?: (title: string) => void;
	} = $props();
</script>

<CardGroup {orientation} {columns} {separated}>
	{#each titles as title, i (title)}
		<Card
			label={title}
			selected={selected === i}
			onclick={clickable ? () => onpick?.(title) : undefined}
		>
			{#if image}<CardImage src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt={title} />{/if}
			<CardHeader>
				<CardTitle>{title}</CardTitle>
			</CardHeader>
			<CardFooter>
				<CardButton>Act</CardButton>
			</CardFooter>
			{#if nested && i === 0}
				<Card label="Inner">
					<CardHeader>
						<CardTitle>Inner</CardTitle>
					</CardHeader>
				</Card>
			{/if}
		</Card>
	{/each}
</CardGroup>
