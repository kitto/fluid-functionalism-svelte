<!-- Ported from mickadesign/fluid-functionalism app/docs/field/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. FieldError mounts only when there is a message
	// (a snippet always counts as content here, where upstream drops an empty one).
	import {
		Field,
		FieldContent,
		FieldDescription,
		FieldError,
		FieldGroup,
		FieldLabel,
		FieldLegend,
		FieldSeparator,
		FieldSet,
		FieldTitle,
	} from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import {
		Select,
		SelectContent,
		SelectItem,
		SelectTrigger,
	} from '#lib/components/ui/select/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { apiReference } from '#lib/docs/api/field.js';
	import RequestForm from './request-form.svelte';
	import {
		checkboxCode,
		choiceCode,
		errorCode,
		fieldsetCode,
		formCode,
		horizontalCode,
		inputCode,
		selectCode,
		separatorCode,
		textareaCode,
	} from './code.js';

	let department = $state('');
	let language = $state('en');
</script>

<svelte:head>
	<title>Field · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Field"
	slug="field"
	description="Labels, controls, help text, and errors composed into accessible form fields."
>
	<DocSection title="Form">
		<ComponentPreview code={formCode}>
			<RequestForm />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Input">
		<ComponentPreview code={inputCode}>
			<div class="w-full max-w-sm">
				<Field>
					<FieldLabel for="field-username">Username</FieldLabel>
					<Input id="field-username" placeholder="ada" />
					<FieldDescription>Choose a unique username for your account.</FieldDescription>
				</Field>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Textarea">
		<ComponentPreview code={textareaCode}>
			<div class="w-full max-w-sm">
				<Field>
					<FieldLabel for="field-feedback">Feedback</FieldLabel>
					<Textarea id="field-feedback" placeholder="What worked, what didn't?" />
					<FieldDescription>It grows with your text.</FieldDescription>
				</Field>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Select">
		<ComponentPreview code={selectCode}>
			<div class="w-full max-w-sm">
				<Field>
					<FieldLabel for="field-department">Department</FieldLabel>
					<Select value={department} onValueChange={(v) => (department = v as string)}>
						<SelectTrigger id="field-department" placeholder="Choose a department" class="w-full" />
						<SelectContent>
							<SelectItem index={0} value="design">Design</SelectItem>
							<SelectItem index={1} value="engineering">Engineering</SelectItem>
							<SelectItem index={2} value="research">Research</SelectItem>
						</SelectContent>
					</Select>
					<FieldDescription>Where you spend most of your week.</FieldDescription>
				</Field>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Checkbox">
		<ComponentPreview code={checkboxCode}>
			<div class="w-full max-w-sm">
				<FieldSet>
					<FieldLegend variant="label">Notify me about</FieldLegend>
					<FieldGroup>
						<Field orientation="horizontal">
							<Checkbox id="field-replies" defaultChecked />
							<FieldLabel for="field-replies">Replies to my comments</FieldLabel>
						</Field>
						<Field orientation="horizontal">
							<Checkbox id="field-mentions" />
							<FieldContent>
								<FieldLabel for="field-mentions">Mentions</FieldLabel>
								<FieldDescription>Only from people in your workspace.</FieldDescription>
							</FieldContent>
						</Field>
					</FieldGroup>
				</FieldSet>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Choice card">
		<ComponentPreview code={choiceCode}>
			<div class="w-full max-w-sm">
				<FieldGroup>
					<FieldLabel for="field-kubernetes">
						<Field orientation="horizontal">
							<Checkbox id="field-kubernetes" defaultChecked />
							<FieldContent>
								<FieldTitle>Kubernetes</FieldTitle>
								<FieldDescription>Run GPU workloads on a K8s cluster.</FieldDescription>
							</FieldContent>
						</Field>
					</FieldLabel>
					<FieldLabel for="field-vm">
						<Field orientation="horizontal">
							<Checkbox id="field-vm" />
							<FieldContent>
								<FieldTitle>Virtual machine</FieldTitle>
								<FieldDescription>Access a cluster to run GPU workloads.</FieldDescription>
							</FieldContent>
						</Field>
					</FieldLabel>
				</FieldGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Fieldset">
		<ComponentPreview code={fieldsetCode}>
			<div class="w-full max-w-sm">
				<FieldSet>
					<FieldLegend>Address</FieldLegend>
					<FieldDescription>We need your address to deliver your order.</FieldDescription>
					<FieldGroup>
						<Field>
							<FieldLabel for="field-street">Street address</FieldLabel>
							<Input id="field-street" placeholder="123 Main St" />
						</Field>
						<div class="grid grid-cols-2 gap-4">
							<Field>
								<FieldLabel for="field-city">City</FieldLabel>
								<Input id="field-city" placeholder="Paris" />
							</Field>
							<Field>
								<FieldLabel for="field-zip">Postal code</FieldLabel>
								<Input id="field-zip" placeholder="75001" />
							</Field>
						</div>
					</FieldGroup>
				</FieldSet>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Validation and errors">
		<ComponentPreview code={errorCode}>
			<div class="flex w-full max-w-sm flex-col gap-4">
				<Field data-invalid>
					<FieldLabel for="field-work-email">Work email address</FieldLabel>
					<Input id="field-work-email" type="email" value="ada@anthropic" aria-invalid />
					<FieldError>Enter a valid email address</FieldError>
				</Field>
				<FieldError errors={[{ message: 'At least 8 characters' }, { message: 'One number' }]} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Horizontal">
		<ComponentPreview code={horizontalCode}>
			<div class="w-full max-w-md">
				<FieldGroup>
					<Field orientation="horizontal">
						<FieldContent>
							<FieldLabel for="field-language">Language</FieldLabel>
							<FieldDescription>Used across the app and in emails.</FieldDescription>
						</FieldContent>
						<Select value={language} onValueChange={(v) => (language = v as string)}>
							<SelectTrigger id="field-language" placeholder="Pick one" />
							<SelectContent>
								<SelectItem index={0} value="en">English</SelectItem>
								<SelectItem index={1} value="fr">Français</SelectItem>
							</SelectContent>
						</Select>
					</Field>
				</FieldGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Separator">
		<ComponentPreview code={separatorCode}>
			<div class="w-full max-w-sm">
				<FieldGroup>
					<Field>
						<FieldLabel for="field-sso">Work email</FieldLabel>
						<Input id="field-sso" type="email" placeholder="you@company.com" />
					</Field>
					<FieldSeparator>Or continue with</FieldSeparator>
					<Button variant="secondary" class="w-full">Continue with SSO</Button>
				</FieldGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable groups={apiReference} />
	</DocSection>
</DocPage>
