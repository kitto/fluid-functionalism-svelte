<!-- Fixture for tests/omit.test.ts (base Accordion, standalone). -->
<script lang="ts">
	import {
		Accordion,
		AccordionItem,
		AccordionTrigger,
		AccordionContent,
	} from '#lib/components/ui/accordion/index.js';
</script>

<Accordion data-testid="solo">
	<AccordionItem value="a">
		<AccordionTrigger>Only</AccordionTrigger>
		<AccordionContent>Only body</AccordionContent>
	</AccordionItem>
</Accordion>
