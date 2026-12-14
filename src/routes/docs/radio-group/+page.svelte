<!-- Ported from mickadesign/fluid-functionalism app/docs/radio-group/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: the code sample is Svelte. Upstream's page draws the Radix flavor; this one draws
	// the Base UI flavor, the only one ported.
	import { RadioGroup, RadioItem } from '#lib/components/ui/radio-group/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { groupProps, itemProps } from '#lib/docs/api/radio-group.js';
	import { basicCode } from './code.js';

	const options = ['Option A', 'Option B', 'Option C'];
	let selected = $state(0);
</script>

<svelte:head>
	<title>RadioGroup · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="RadioGroup"
	slug="radio-group"
	description="Radio button group with fluid hover and animated selection."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<RadioGroup selectedIndex={selected}>
				{#each options as label, i (label)}
					<RadioItem index={i} {label} selected={selected === i} onSelect={() => (selected = i)} />
				{/each}
			</RadioGroup>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — RadioGroup">
		<PropsTable props={groupProps} />
	</DocSection>

	<DocSection title="API Reference — RadioItem">
		<PropsTable props={itemProps} />
	</DocSection>
</DocPage>
