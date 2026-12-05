<!-- Ported from mickadesign/fluid-functionalism app/docs/input-copy/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import { InputCopy } from '#lib/components/ui/input-copy/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { inputCopyProps } from '#lib/docs/api/input-copy.js';
	import {
		basicCode,
		labelCode,
		buttonVariantCode,
		alignLeftCode,
		disabledCode,
		callbackCode,
	} from './code.js';

	const INSTALL = 'npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json';
	let copyCount = $state(0);
</script>

<svelte:head>
	<title>InputCopy · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="InputCopy"
	slug="input-copy"
	description="Read-only input with a copy-to-clipboard button and animated check feedback."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<div class="w-72">
				<InputCopy value={INSTALL} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With Label">
		<ComponentPreview code={labelCode}>
			<div class="w-72">
				<InputCopy label="Install command" value={INSTALL} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Button Variant">
		<ComponentPreview code={buttonVariantCode}>
			<div class="w-72">
				<InputCopy variant="button" value={INSTALL} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Left Aligned">
		<ComponentPreview code={alignLeftCode}>
			<div class="flex flex-col gap-4 w-72">
				<InputCopy align="left" value={INSTALL} />
				<InputCopy variant="button" align="left" value={INSTALL} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Disabled">
		<ComponentPreview code={disabledCode}>
			<div class="w-72">
				<InputCopy label="Invite code" value="ABCD-1234-EFGH" disabled />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Copy Callback">
		<ComponentPreview code={callbackCode}>
			<div class="w-72 flex flex-col gap-2">
				<InputCopy
					label="Share link"
					value="https://fluidfunctionalism.com/r/input-copy"
					onCopy={() => (copyCount += 1)}
				/>
				<p class="text-site-caption text-muted-foreground px-1">
					Copied {copyCount}
					{copyCount === 1 ? 'time' : 'times'}
				</p>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable props={inputCopyProps} />
	</DocSection>
</DocPage>
