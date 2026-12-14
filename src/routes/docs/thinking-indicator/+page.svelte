<!-- Ported from mickadesign/fluid-functionalism app/docs/thinking-indicator/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import { ThinkingIndicator } from '#lib/components/ui/thinking-indicator/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { indicatorProps } from '#lib/docs/api/thinking-indicator.js';
	import { basicCode } from './code.js';
</script>

<svelte:head>
	<title>ThinkingIndicator · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="ThinkingIndicator"
	slug="thinking-indicator"
	description="Animated status indicator with morphing SVG and cycling text."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<ThinkingIndicator />
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable props={indicatorProps} />
	</DocSection>
</DocPage>
