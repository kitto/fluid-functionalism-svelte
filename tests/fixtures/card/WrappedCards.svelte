<!-- Fixture for tests/card.test.ts: two cards inside a wrapper element, then one card placed
     directly in the group. -->
<script lang="ts">
	import { Card, CardGroup, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
</script>

<CardGroup>
	<div data-testid="wrapper">
		{#each ['A', 'B'] as title (title)}
			<Card label={title} onclick={() => {}}>
				<CardHeader><CardTitle>{title}</CardTitle></CardHeader>
			</Card>
		{/each}
	</div>
	<Card label="C" onclick={() => {}}>
		<CardHeader><CardTitle>C</CardTitle></CardHeader>
	</Card>
</CardGroup>
