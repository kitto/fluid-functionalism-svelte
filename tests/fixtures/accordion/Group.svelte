<!-- Fixture for tests/fluid-hover-row-renders.test.ts: upstream's four-item AccordionGroup. -->
<script lang="ts">
	import {
		AccordionGroup,
		AccordionItem,
		AccordionTrigger,
		AccordionContent,
	} from '#lib/components/ui/accordion/index.js';
</script>

<AccordionGroup defaultValue="a">
	{#each ['a', 'b', 'c', 'd'] as value, i (value)}
		<AccordionItem {value} index={i} data-top={i * 40} data-item="item-{value}">
			<AccordionTrigger>Item {value}</AccordionTrigger>
			<AccordionContent>Body {value}</AccordionContent>
		</AccordionItem>
	{/each}
</AccordionGroup>
