<!-- Ported from mickadesign/fluid-functionalism app/docs/code-block/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. PENDING(highlight): the "Highlighted" section needs
	// the site's Shiki highlighter, which this site doesn't have yet.
	import { CodeBlock } from '#lib/components/ui/code-block/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import Code from '#lib/docs/code.svelte';
	import { props } from '#lib/docs/api/code-block.js';
	import { SAMPLE, OUTPUT, basicCode, outputCode } from './code.js';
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
