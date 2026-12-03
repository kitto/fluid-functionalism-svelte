<!-- Ported from mickadesign/fluid-functionalism app/docs/checkbox-group/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code sample is Svelte, and the checked set a SvelteSet, for upstream's
	// useState of a Set. Upstream's page draws the Radix flavor; this one draws the Base UI
	// flavor, the only one ported.
	import { SvelteSet } from 'svelte/reactivity';
	import { CheckboxGroup, CheckboxItem } from '#lib/components/ui/checkbox-group/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { groupProps, itemProps } from '#lib/docs/api/checkbox-group.js';
	import { basicCode } from './code.js';

	const items = ['Apples', 'Bananas', 'Cherries', 'Dates'];
	const checked = new SvelteSet([0]);
</script>

<svelte:head>
	<title>CheckboxGroup · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="CheckboxGroup"
	slug="checkbox-group"
	description="Checkbox group with merged backgrounds for contiguous selections."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<CheckboxGroup checkedIndices={checked}>
				{#each items as label, i (label)}
					<CheckboxItem
						index={i}
						{label}
						checked={checked.has(i)}
						onToggle={() => {
							if (checked.has(i)) checked.delete(i);
							else checked.add(i);
						}}
					/>
				{/each}
			</CheckboxGroup>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — CheckboxGroup">
		<PropsTable props={groupProps} />
	</DocSection>

	<DocSection title="API Reference — CheckboxItem">
		<PropsTable props={itemProps} />
	</DocSection>
</DocPage>
