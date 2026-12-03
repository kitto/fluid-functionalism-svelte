<!-- Ported from mickadesign/fluid-functionalism app/docs/input/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import { Input } from '#lib/components/ui/input/index.js';
	import {
		Field,
		FieldDescription,
		FieldError,
		FieldLabel,
	} from '#lib/components/ui/field/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { inputProps } from '#lib/docs/api/input.js';
	import {
		basicCode,
		buttonCode,
		disabledCode,
		fieldCode,
		invalidCode,
		typesCode,
	} from './code.js';
</script>

<svelte:head>
	<title>Input · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Input"
	slug="input"
	description="A single-line text field in the Select trigger's hairline, with a neutral focus border."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<div class="w-full max-w-xs">
				<Input type="email" placeholder="you@company.com" aria-label="Email" />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With Field">
		<ComponentPreview code={fieldCode}>
			<div class="w-full max-w-xs">
				<Field>
					<FieldLabel for="input-username">Username</FieldLabel>
					<Input id="input-username" placeholder="ada" />
					<FieldDescription>Choose a unique username for your account.</FieldDescription>
				</Field>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Invalid">
		<ComponentPreview code={invalidCode}>
			<div class="w-full max-w-xs">
				<Field data-invalid>
					<FieldLabel for="input-email">Work email address</FieldLabel>
					<Input id="input-email" type="email" value="ada@anthropic" aria-invalid />
					<FieldError>Enter a valid email address</FieldError>
				</Field>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Disabled">
		<ComponentPreview code={disabledCode}>
			<div class="w-full max-w-xs">
				<Input placeholder="Read-only workspace" disabled aria-label="Workspace" />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Types">
		<ComponentPreview code={typesCode}>
			<div class="flex w-full max-w-xs flex-col gap-3">
				<Input type="password" placeholder="Password" aria-label="Password" />
				<Input type="number" placeholder="Seats" min={1} aria-label="Seats" />
				<Input type="file" aria-label="Attachment" />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With a button">
		<ComponentPreview code={buttonCode}>
			<div class="flex w-full max-w-sm gap-2">
				<Input type="email" placeholder="you@company.com" aria-label="Email" />
				<Button>Subscribe</Button>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable props={inputProps} />
	</DocSection>
</DocPage>
