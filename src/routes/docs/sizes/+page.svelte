<!-- Ported from mickadesign/fluid-functionalism app/docs/sizes/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code sample is Svelte, and the page's demos are their own components
	// beside it. The prose keeps upstream's "React context crosses portals": Svelte's
	// does too. The Typography link waits for that page (nav.ts), so the prerender never
	// follows it to a 404.
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import Code from '#lib/docs/code.svelte';
	import { CONSUMER_PROPS, PROVIDER_PROPS } from '#lib/docs/api/sizes.js';
	import { PORTED_DOCS } from '#lib/docs/nav.js';
	import ToolbarDemo from './toolbar-demo.svelte';
	import CompactRegionDemo from './compact-region-demo.svelte';
	import TokenInspectorDemo from './token-inspector-demo.svelte';
	import TokenTable from './token-table.svelte';
	import { TOOLBAR_CODE } from './code.js';
</script>

<svelte:head>
	<title>Sizes · Fluid Functionalism for Svelte</title>
</svelte:head>

{#snippet description()}
	Two component sizes: a 36px default and a 28px compact. Press<Code>S</Code> to toggle on the website.
{/snippet}

<DocPage title="Sizes" {description} slug="sizes">
	<DocSection title="The principle">
		<p class="text-site-body text-muted-foreground">
			An interface reads as one product when its controls share a sizing rhythm. A button next to a
			select next to a tab should land on the same height.
		</p>
		<p class="text-site-body text-muted-foreground">
			Each size scales text, icons, and padding together.
		</p>
		<p class="text-site-body text-muted-foreground">
			Compact is for dense, data-heavy tools; default is the right call for everything else.
		</p>
		<ComponentPreview code={TOOLBAR_CODE} minHeightClass="min-h-[220px]">
			<ToolbarDemo />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Typography scale">
		<p class="text-site-body text-muted-foreground">
			Type follows the ladder. Compact drops each of the six roles one notch, size and leading
			together, so a dense screen keeps the same hierarchy at a smaller size. The full scale lives
			on
			{#if PORTED_DOCS.has('typography')}
				<a href="/docs/typography" class="mx-1 text-foreground underline underline-offset-4"
					>Typography</a
				>{:else}<span class="mx-1 text-foreground">Typography</span>{/if}.
		</p>
	</DocSection>

	<DocSection title="Compact regions">
		<p class="text-site-body text-muted-foreground">
			Density is a region decision, not a per-control one. Wrap the region in a<Code
				>SizeProvider</Code
			> and everything inside follows — menus included, since React context crosses portals.
		</p>
		<CompactRegionDemo />
	</DocSection>

	<DocSection title="Token reference">
		<p class="text-site-body text-muted-foreground">
			The table, measured live: hover a control below and every number in the readout is a token
			from this table. Flip the step and the element re-measures under your cursor.
		</p>
		<TokenInspectorDemo />
		<TokenTable />
	</DocSection>

	<DocSection title="SizeProvider props">
		<PropsTable props={PROVIDER_PROPS} />
	</DocSection>

	<DocSection title="Component size prop">
		<PropsTable props={CONSUMER_PROPS} />
	</DocSection>
</DocPage>
