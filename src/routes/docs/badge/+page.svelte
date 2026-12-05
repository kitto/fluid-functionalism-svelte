<!-- Ported from mickadesign/fluid-functionalism app/docs/badge/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import { Badge, badgeColors, type BadgeColor } from '#lib/components/ui/badge/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { badgeProps } from '#lib/docs/api/badge.js';
	import { solidCode, ghostCode, dotCode, colorsCode } from './code.js';

	const allColors = Object.keys(badgeColors) as BadgeColor[];
</script>

<svelte:head>
	<title>Badge · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Badge"
	slug="badge"
	description="Compact label for status, category, or metadata. Supports solid, dot, and ghost variants with Tailwind colors."
>
	<DocSection title="Solid">
		<ComponentPreview code={solidCode}>
			<div class="flex flex-wrap items-center gap-2">
				<Badge color="violet">Fiction</Badge>
				<Badge color="amber">Science</Badge>
				<Badge color="green">Philosophy</Badge>
				<Badge color="blue">History</Badge>
				<Badge color="rose">Poetry</Badge>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Dot">
		<ComponentPreview code={dotCode}>
			<div class="flex flex-wrap items-center gap-2">
				<Badge variant="dot" color="violet">Fiction</Badge>
				<Badge variant="dot" color="amber">Science</Badge>
				<Badge variant="dot" color="green">Philosophy</Badge>
				<Badge variant="dot" color="blue">History</Badge>
				<Badge variant="dot" color="rose">Poetry</Badge>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Ghost">
		<ComponentPreview code={ghostCode}>
			<div class="flex flex-wrap items-center gap-4 text-muted-foreground">
				<Badge variant="ghost" color="green">Success</Badge>
				<Badge variant="ghost" color="blue">Processing</Badge>
				<Badge variant="ghost" color="gray">Pending</Badge>
				<Badge variant="ghost" color="red">Failed</Badge>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Colors">
		<ComponentPreview code={colorsCode}>
			<div class="flex flex-col gap-3">
				<div class="flex flex-wrap items-center gap-2">
					{#each allColors as c (c)}
						<Badge color={c}>
							{c.charAt(0).toUpperCase() + c.slice(1)}
						</Badge>
					{/each}
				</div>
				<div class="flex flex-wrap items-center gap-2">
					{#each allColors as c (c)}
						<Badge variant="dot" color={c}>
							{c.charAt(0).toUpperCase() + c.slice(1)}
						</Badge>
					{/each}
				</div>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable props={badgeProps} />
	</DocSection>
</DocPage>
