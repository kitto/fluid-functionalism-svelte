// Ported from mickadesign/fluid-functionalism app/docs/accordion/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const standaloneCode = `<script lang="ts">
  import {
    Accordion, AccordionItem, AccordionTrigger, AccordionContent,
  } from '$lib/components/ui/accordion';
</script>

<Accordion type="single" collapsible defaultValue="item-1">
  <AccordionItem value="item-1">
    <AccordionTrigger>What is this component?</AccordionTrigger>
    <AccordionContent>
      A collapsible accordion with animated expand/collapse and spring-animated chevron.
    </AccordionContent>
  </AccordionItem>
</Accordion>`;

export const groupedCode = `<script lang="ts">
  import {
    AccordionGroup, AccordionItem, AccordionTrigger, AccordionContent,
  } from '$lib/components/ui/accordion';
</script>

<AccordionGroup type="single" collapsible defaultValue="item-1">
  <AccordionItem value="item-1" index={0}>
    <AccordionTrigger>Getting Started</AccordionTrigger>
    <AccordionContent>
      Install the component and import it into your project. The accordion
      supports both single and multiple expand modes.
    </AccordionContent>
  </AccordionItem>
  <AccordionItem value="item-2" index={1}>
    <AccordionTrigger>Styling</AccordionTrigger>
    <AccordionContent>
      The component integrates with the shape system for rounded, pill or
      sharp border-radius variants. All animations use spring physics.
    </AccordionContent>
  </AccordionItem>
  <AccordionItem value="item-3" index={2}>
    <AccordionTrigger>Accessibility</AccordionTrigger>
    <AccordionContent>
      Built on Radix UI or Base UI Accordion (your pick) with WAI-ARIA
      attributes, keyboard navigation, and focus management.
    </AccordionContent>
  </AccordionItem>
  <AccordionItem value="item-4" index={3}>
    <AccordionTrigger>Animation</AccordionTrigger>
    <AccordionContent>
      Smooth height transitions and spring-animated chevron rotation.
      The fluid hover background tracks your cursor.
    </AccordionContent>
  </AccordionItem>
</AccordionGroup>`;

export const multipleCode = `<script lang="ts">
  import {
    AccordionGroup, AccordionItem, AccordionTrigger, AccordionContent,
  } from '$lib/components/ui/accordion';
</script>

<AccordionGroup type="multiple" defaultValue={["item-1", "item-3"]}>
  <AccordionItem value="item-1" index={0}>
    <AccordionTrigger>First Section</AccordionTrigger>
    <AccordionContent>
      Multiple items can be expanded at the same time.
    </AccordionContent>
  </AccordionItem>
  <AccordionItem value="item-2" index={1}>
    <AccordionTrigger>Second Section</AccordionTrigger>
    <AccordionContent>
      Click any trigger to expand or collapse independently.
    </AccordionContent>
  </AccordionItem>
  <AccordionItem value="item-3" index={2}>
    <AccordionTrigger>Third Section</AccordionTrigger>
    <AccordionContent>
      Each item operates independently in multiple mode.
    </AccordionContent>
  </AccordionItem>
</AccordionGroup>`;

export const rowHighlightCode = `<script lang="ts">
  import {
    AccordionGroup, AccordionItem, AccordionTrigger, AccordionContent,
  } from '$lib/components/ui/accordion';
</script>

<!-- highlight="trigger": an expanded item stops holding a tint. The fill
     scopes to the row and waits for hover, so the open panel sits on the
     page's own surface — the way a sidebar row highlights without
     colouring its sub-tree. -->
<AccordionGroup type="single" collapsible defaultValue="item-1" highlight="trigger">
  <AccordionItem value="item-1" index={0}>
    <AccordionTrigger>Expanded, but not tinted</AccordionTrigger>
    <AccordionContent>
      The panel reads as part of the page rather than a filled block.
    </AccordionContent>
  </AccordionItem>
  <AccordionItem value="item-2" index={1}>
    <AccordionTrigger>Hover any row</AccordionTrigger>
    <AccordionContent>
      The fill follows your cursor instead of marking a state.
    </AccordionContent>
  </AccordionItem>
</AccordionGroup>`;
