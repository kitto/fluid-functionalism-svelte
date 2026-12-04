<!-- Ported from mickadesign/fluid-functionalism app/docs/code-block/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. The Highlighted demo takes the sample's colors from
	// the site's build-time highlighting (the docs layout's server load), not a client effect.
	import { CodeBlock } from '#lib/components/ui/code-block/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import Code from '#lib/docs/code.svelte';
	import { props } from '#lib/docs/api/code-block.js';
	import { useHighlighted } from '#lib/docs/highlighted.js';
	import HighlightedCode from '#lib/docs/highlighted-code.svelte';
	import { SAMPLE, OUTPUT, basicCode, highlightedCode, outputCode } from './code.js';

	/** The sample colored by the site's own Shiki setup, to show children in use. */
	const highlighted = useHighlighted();
	const sampleColors = $derived(highlighted(SAMPLE));
</script>

<svelte:head>
	<title>CodeBlock · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="CodeBlock"
	slug="code-block"
	description="Code or command output with a copy button."
>
	<DocSection title="Basic">
		<p class="text-site-body text-muted-foreground">
			Press the copy button: the icon gives way to a check that draws itself, then comes back after
			2 seconds.
		</p>
		<ComponentPreview code={basicCode}>
			<div class="flex w-full max-w-[480px] flex-col gap-3">
				<CodeBlock language="tsx" code={SAMPLE} />
				<CodeBlock title="greeting.tsx" code={SAMPLE} lineNumbers />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Highlighted">
		<p class="text-site-body text-muted-foreground">
			The block ships no highlighter. Pass colored markup as children and
			<Code>code</Code> stays the plain string the button copies.
		</p>
		<ComponentPreview code={highlightedCode}>
			<div class="w-full max-w-[480px]">
				{#if sampleColors}
					<CodeBlock language="tsx" code={SAMPLE}>
						<div><HighlightedCode code={sampleColors} /></div>
					</CodeBlock>
				{:else}
					<CodeBlock language="tsx" code={SAMPLE} />
				{/if}
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Output">
		<p class="text-site-body text-muted-foreground">
			For logs and command output, <Code>wrap</Code> the lines, cap the height, and drop the header. The
			copy button floats in the corner.
		</p>
		<ComponentPreview code={outputCode}>
			<div class="w-full max-w-[480px]">
				<CodeBlock code={OUTPUT} wrap maxHeight={160} hideHeader />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable {props} />
	</DocSection>
</DocPage>
