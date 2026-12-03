<!-- Ported from mickadesign/fluid-functionalism app/docs/textarea/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import { Textarea } from '#lib/components/ui/textarea/index.js';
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
	import { textareaProps } from '#lib/docs/api/textarea.js';
	import { basicCode, buttonCode, disabledCode, fieldCode, invalidCode } from './code.js';
</script>

<svelte:head>
	<title>Textarea · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Textarea"
	slug="textarea"
	description="A multi-line text field with the Input's hairline that grows with its content."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<div class="w-full max-w-sm">
				<Textarea placeholder="Type your message here." aria-label="Message" />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With Field">
		<ComponentPreview code={fieldCode}>
			<div class="w-full max-w-sm">
				<Field>
					<FieldLabel for="textarea-feedback">Feedback</FieldLabel>
					<Textarea id="textarea-feedback" placeholder="What worked, what didn't?" />
					<FieldDescription>It grows with your text.</FieldDescription>
				</Field>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Invalid">
		<ComponentPreview code={invalidCode}>
			<div class="w-full max-w-sm">
				<Field data-invalid>
					<FieldLabel for="textarea-bio">Bio</FieldLabel>
					<Textarea id="textarea-bio" value="Hi" aria-invalid />
					<FieldError>Write at least 20 characters</FieldError>
				</Field>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Disabled">
		<ComponentPreview code={disabledCode}>
			<div class="w-full max-w-sm">
				<Textarea placeholder="Comments are closed." disabled aria-label="Comment" />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With a button">
		<ComponentPreview code={buttonCode}>
			<div class="flex w-full max-w-sm flex-col gap-2">
				<Textarea placeholder="Type your message here." aria-label="Message" />
				<Button>Send message</Button>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable props={textareaProps} />
	</DocSection>
</DocPage>
