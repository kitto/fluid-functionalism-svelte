<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (AccordionPreview) -->
<script lang="ts">
	// Svelte: the Base UI flavor's AccordionGroup, where upstream's tile draws the Radix one.
	import {
		AccordionGroup,
		AccordionItem,
		AccordionTrigger,
		AccordionContent,
	} from '#lib/components/ui/accordion/index.js';
	import { ACCORDION_ITEMS } from '../demo-data.js';
</script>

<div class="w-full max-w-[420px]">
	<AccordionGroup type="single" defaultValue="item-1" class="w-full">
		{#each ACCORDION_ITEMS as item, i (item.value)}
			<AccordionItem value={item.value} index={i}>
				<AccordionTrigger>{item.title}</AccordionTrigger>
				<AccordionContent>{item.content}</AccordionContent>
			</AccordionItem>
		{/each}
	</AccordionGroup>
</div>
