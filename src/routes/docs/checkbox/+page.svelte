<!-- Ported from mickadesign/fluid-functionalism app/docs/checkbox/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. Upstream's page draws the flavor the site is set to;
	// this one draws the Base UI flavor, the only one ported.
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import {
		Field,
		FieldContent,
		FieldDescription,
		FieldError,
		FieldLabel,
	} from '#lib/components/ui/field/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { checkboxProps } from '#lib/docs/api/checkbox.js';
	import { basicCode, descriptionCode, statesCode } from './code.js';
</script>

<svelte:head>
	<title>Checkbox · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Checkbox"
	slug="checkbox"
	description="A single checkbox: a hairline square that darkens on hover and a check that draws itself."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<Field orientation="horizontal" class="w-auto">
				<Checkbox id="cb-terms" />
				<FieldLabel for="cb-terms">Accept terms and conditions</FieldLabel>
			</Field>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With a description">
		<ComponentPreview code={descriptionCode}>
			<div class="w-full max-w-xs">
				<Field orientation="horizontal">
					<Checkbox id="cb-updates" defaultChecked />
					<FieldContent>
						<FieldLabel for="cb-updates">Product updates</FieldLabel>
						<FieldDescription>One email a month, never more.</FieldDescription>
					</FieldContent>
				</Field>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Invalid and disabled">
		<ComponentPreview code={statesCode}>
			<div class="flex w-full max-w-xs flex-col gap-5">
				<Field orientation="horizontal" data-invalid>
					<Checkbox id="cb-consent" aria-invalid />
					<FieldContent>
						<FieldLabel for="cb-consent">I agree to the code of conduct</FieldLabel>
						<FieldError>Required to join the event</FieldError>
					</FieldContent>
				</Field>
				<Field orientation="horizontal">
					<Checkbox id="cb-locked" defaultChecked disabled />
					<FieldLabel for="cb-locked">Managed by your admin</FieldLabel>
				</Field>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable props={checkboxProps} />
	</DocSection>
</DocPage>
