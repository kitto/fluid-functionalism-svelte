<!-- Ported from mickadesign/fluid-functionalism app/docs/input-group/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte, and bind the value.
	import { useIcon } from '#lib/icon-context/index.js';
	import { InputGroup, InputField } from '#lib/components/ui/input-group/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { groupProps, fieldProps } from '#lib/docs/api/input-group.js';
	import { basicCode, multipleCode, errorCode } from './code.js';

	const search = useIcon('search');
	const mail = useIcon('mail');

	let searchValue = $state('');
	let name = $state('');
	let email = $state('');
	let errorEmail = $state('bad@');
</script>

<svelte:head>
	<title>InputGroup · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="InputGroup"
	slug="input-group"
	description="Input field group with fluid hover and validation."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<InputGroup>
				<InputField
					index={0}
					label="Search"
					placeholder="Search teamspaces..."
					icon={search()}
					bind:value={searchValue}
				/>
			</InputGroup>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Multiple Fields">
		<ComponentPreview code={multipleCode}>
			<InputGroup>
				<InputField index={0} label="Name" placeholder="Your name" bind:value={name} />
				<InputField
					index={1}
					label="Email"
					placeholder="you@example.com"
					icon={mail()}
					bind:value={email}
				/>
			</InputGroup>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Error State">
		<ComponentPreview code={errorCode}>
			<InputGroup>
				<InputField
					index={0}
					label="Email"
					placeholder="you@example.com"
					icon={mail()}
					bind:value={errorEmail}
					error="Please enter a valid email address."
				/>
			</InputGroup>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — InputGroup">
		<PropsTable props={groupProps} />
	</DocSection>

	<DocSection title="API Reference — InputField">
		<PropsTable props={fieldProps} />
	</DocSection>
</DocPage>
