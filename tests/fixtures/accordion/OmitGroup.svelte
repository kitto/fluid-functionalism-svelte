<!-- Fixture for tests/omit.test.ts (base AccordionGroup). -->
<script lang="ts">
	import {
		AccordionGroup,
		AccordionItem,
		AccordionTrigger,
		AccordionContent,
	} from '#lib/components/ui/accordion/index.js';
</script>

<AccordionGroup type="single" collapsible defaultValue="a" data-testid="group" aria-label="FAQ">
	<AccordionItem value="a" index={0}>
		<AccordionTrigger>First</AccordionTrigger>
		<AccordionContent>First body</AccordionContent>
	</AccordionItem>
	<AccordionItem value="b" index={1}>
		<AccordionTrigger>Second</AccordionTrigger>
		<AccordionContent>Second body</AccordionContent>
	</AccordionItem>
</AccordionGroup>
