// Ported from mickadesign/fluid-functionalism registry/base/accordion.tsx @ d26eb157 (exports)
import Accordion from './accordion.svelte';

export { Accordion };
export { default as AccordionGroup } from './accordion-group.svelte';
export { default as AccordionItem } from './accordion-item.svelte';
export { default as AccordionTrigger } from './accordion-trigger.svelte';
export { default as AccordionContent } from './accordion-content.svelte';
export type {
	AccordionProps,
	AccordionGroupProps,
	AccordionItemProps,
	AccordionTriggerProps,
	AccordionContentProps,
} from './accordion.js';
export default Accordion;
