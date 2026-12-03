<!-- Ported from mickadesign/fluid-functionalism app/docs/switch/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. Upstream's page draws the Radix flavor; this one draws
	// the Base UI flavor, the only one ported.
	import { Switch } from '#lib/components/ui/switch/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { switchProps } from '#lib/docs/api/switch.js';
	import { basicCode, disabledCode } from './code.js';

	let checked = $state(false);
</script>

<svelte:head>
	<title>Switch · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage title="Switch" slug="switch" description="Toggle switch with animated thumb and label.">
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<Switch label="Notifications" {checked} onToggle={() => (checked = !checked)} />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Disabled">
		<ComponentPreview code={disabledCode}>
			<Switch label="Disabled option" checked={false} onToggle={() => {}} disabled />
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable props={switchProps} />
	</DocSection>
</DocPage>
