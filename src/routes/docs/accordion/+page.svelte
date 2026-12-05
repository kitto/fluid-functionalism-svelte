<!-- Ported from mickadesign/fluid-functionalism app/docs/accordion/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. Upstream's page shows the Radix flavor; only the
	// Base UI flavor is ported, so the previews use it.
	import {
		Accordion,
		AccordionGroup,
		AccordionItem,
		AccordionTrigger,
		AccordionContent,
	} from '#lib/components/ui/accordion/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { contentProps, itemProps, rootProps, triggerProps } from '#lib/docs/api/accordion.js';
	import { groupedCode, multipleCode, rowHighlightCode, standaloneCode } from './code.js';
</script>

<svelte:head>
	<title>Accordion · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Accordion"
	slug="accordion"
	description="Collapsible sections with animated expand/collapse and fluid hover in grouped mode."
>
	<!-- PENDING: the Playground section; the playgrounds are not in version 1. -->

	<DocSection title="Standalone">
		<p class="text-site-body text-muted-foreground">
			A single collapsible item with its own hover state.
		</p>
		<ComponentPreview code={standaloneCode} align="top">
			<div class="flex min-h-[120px] items-center">
				<Accordion type="single" collapsible defaultValue="item-1">
					<AccordionItem value="item-1">
						<AccordionTrigger>What is this component?</AccordionTrigger>
						<AccordionContent>
							A collapsible accordion with animated expand/collapse and spring-animated chevron.
						</AccordionContent>
					</AccordionItem>
				</Accordion>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Single Expand">
		<p class="text-site-body text-muted-foreground">
			Multiple items with fluid hover — only one can be expanded at a time.
		</p>
		<ComponentPreview code={groupedCode} align="top">
			<AccordionGroup type="single" collapsible defaultValue="item-1">
				<AccordionItem value="item-1" index={0}>
					<AccordionTrigger>Getting Started</AccordionTrigger>
					<AccordionContent>
						Install the component and import it into your project. The accordion supports both
						single and multiple expand modes.
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="item-2" index={1}>
					<AccordionTrigger>Styling</AccordionTrigger>
					<AccordionContent>
						The component integrates with the shape system for rounded, pill or sharp border-radius
						variants. All animations use spring physics.
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="item-3" index={2}>
					<AccordionTrigger>Accessibility</AccordionTrigger>
					<AccordionContent>
						Built on Radix UI or Base UI Accordion (your pick) with WAI-ARIA attributes, keyboard
						navigation, and focus management.
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="item-4" index={3}>
					<AccordionTrigger>Animation</AccordionTrigger>
					<AccordionContent>
						Smooth height transitions and spring-animated chevron rotation. The fluid hover
						background tracks your cursor.
					</AccordionContent>
				</AccordionItem>
			</AccordionGroup>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Multi Expand">
		<p class="text-site-body text-muted-foreground">
			Multiple items with fluid hover — several can be expanded at once.
		</p>
		<ComponentPreview code={multipleCode} align="top">
			<AccordionGroup type="multiple" defaultValue={['item-1', 'item-3']}>
				<AccordionItem value="item-1" index={0}>
					<AccordionTrigger>First Section</AccordionTrigger>
					<AccordionContent>Multiple items can be expanded at the same time.</AccordionContent>
				</AccordionItem>
				<AccordionItem value="item-2" index={1}>
					<AccordionTrigger>Second Section</AccordionTrigger>
					<AccordionContent>Click any trigger to expand or collapse independently.</AccordionContent
					>
				</AccordionItem>
				<AccordionItem value="item-3" index={2}>
					<AccordionTrigger>Third Section</AccordionTrigger>
					<AccordionContent>Each item operates independently in multiple mode.</AccordionContent>
				</AccordionItem>
			</AccordionGroup>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Row highlight">
		<p class="text-site-body text-muted-foreground">
			With <code>highlight="trigger"</code> an expanded item holds no tint — the fill scopes to the row
			and waits for hover. Suits dense panels, where a block per open item reads as a second layer.
		</p>
		<ComponentPreview code={rowHighlightCode} align="top">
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
				<AccordionItem value="item-3" index={2}>
					<AccordionTrigger>Compare with the sections above</AccordionTrigger>
					<AccordionContent>
						Those hold a block across the row and its panel while open.
					</AccordionContent>
				</AccordionItem>
			</AccordionGroup>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — Accordion / AccordionGroup">
		<PropsTable props={rootProps} />
	</DocSection>

	<DocSection title="API Reference — AccordionItem">
		<PropsTable props={itemProps} />
	</DocSection>

	<DocSection title="API Reference — AccordionTrigger">
		<PropsTable props={triggerProps} />
	</DocSection>

	<DocSection title="API Reference — AccordionContent">
		<PropsTable props={contentProps} />
	</DocSection>
</DocPage>
