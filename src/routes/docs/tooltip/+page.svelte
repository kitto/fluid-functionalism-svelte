<!-- Ported from mickadesign/fluid-functionalism app/docs/tooltip/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. Upstream's page draws the Radix flavor; this one draws
	// the Base UI flavor, the only one ported.
	import {
		ListFilter,
		MousePointer2,
		Pencil,
		Search,
		SlidersHorizontal,
		Square,
		Type,
	} from '@lucide/svelte';
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { apiReference } from '#lib/docs/api/tooltip.js';
	import {
		basicCode,
		placementCode,
		richCode,
		shortcutCode,
		groupCode,
		groupVerticalCode,
		delayCode,
		followCursorCode,
	} from './code.js';

	const groupIcons = [
		{ label: 'Filter', icon: ListFilter },
		{ label: 'Columns', icon: SlidersHorizontal },
		{ label: 'Search components', icon: Search },
	];
	const verticalIcons = [
		{ label: 'Select', icon: MousePointer2 },
		{ label: 'Draw', icon: Pencil },
		{ label: 'Rectangle', icon: Square },
		{ label: 'Text', icon: Type },
	];
</script>

<svelte:head>
	<title>Tooltip · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Tooltip"
	slug="tooltip"
	description="Floating tooltip with spring-based animations, configurable placement, and rich content support."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<Tooltip content="Save your changes">
				{#snippet children(props)}<Button {...props}>Hover me</Button>{/snippet}
			</Tooltip>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Placement">
		<ComponentPreview code={placementCode}>
			<div class="flex gap-3">
				{#each ['top', 'right', 'bottom', 'left'] as const as side (side)}
					{@const label = side[0].toUpperCase() + side.slice(1)}
					<Tooltip content={label} {side}>
						{#snippet children(props)}<Button variant="secondary" {...props}>{label}</Button
							>{/snippet}
					</Tooltip>
				{/each}
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Rich Content">
		<ComponentPreview code={richCode}>
			<Tooltip>
				{#snippet content()}
					<div class="flex flex-col">
						<span style:font-variation-settings={fontWeights.semibold}>Save changes</span>
						<span class="text-muted-foreground">Updates the draft on every device</span>
					</div>
				{/snippet}
				{#snippet children(props)}<Button {...props}>Save</Button>{/snippet}
			</Tooltip>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Keyboard shortcut">
		<ComponentPreview code={shortcutCode}>
			<div class="flex flex-wrap items-center justify-center gap-4">
				<TooltipGroup>
					<Tooltip content="Save" shortcut="⌘S">
						{#snippet children(props)}<Button {...props}>Save</Button>{/snippet}
					</Tooltip>
					<Tooltip content="Close" shortcut="Esc">
						{#snippet children(props)}<Button variant="secondary" {...props}>Close</Button
							>{/snippet}
					</Tooltip>
				</TooltipGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Group">
		<ComponentPreview code={groupCode}>
			<div class="flex gap-1">
				<TooltipGroup>
					{#each groupIcons as { label, icon: Icon } (label)}
						<Tooltip content={label}>
							{#snippet children(props)}
								<Button variant="ghost" size="icon" aria-label={label} {...props}><Icon /></Button>
							{/snippet}
						</Tooltip>
					{/each}
				</TooltipGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Vertical group">
		<ComponentPreview code={groupVerticalCode} minHeightClass="min-h-[240px]">
			<div class="flex flex-col gap-1">
				<TooltipGroup>
					{#each verticalIcons as { label, icon: Icon } (label)}
						<Tooltip content={label} side="right">
							{#snippet children(props)}
								<Button variant="ghost" size="icon" aria-label={label} {...props}><Icon /></Button>
							{/snippet}
						</Tooltip>
					{/each}
				</TooltipGroup>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Follow cursor">
		<ComponentPreview code={followCursorCode} minHeightClass="min-h-[220px]">
			<div class="flex flex-wrap items-center justify-center gap-6">
				<Tooltip content="Following x" side="top" followCursor="x">
					{#snippet children(props)}
						<div
							{...props}
							class="flex h-12 w-64 cursor-default items-center justify-center rounded-lg border border-border text-[12px] text-muted-foreground"
						>
							Move along me
						</div>
					{/snippet}
				</Tooltip>
				<Tooltip content="Following y" side="right" followCursor="y">
					{#snippet children(props)}
						<div
							{...props}
							class="flex h-40 w-12 cursor-default items-center justify-center rounded-lg border border-border text-[12px] text-muted-foreground"
						>
							<span class="rotate-90 whitespace-nowrap">Move along me</span>
						</div>
					{/snippet}
				</Tooltip>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Delay">
		<ComponentPreview code={delayCode}>
			<div class="flex gap-3">
				<Tooltip content="Instant" delayDuration={0}>
					{#snippet children(props)}<Button variant="secondary" {...props}>No delay</Button
						>{/snippet}
				</Tooltip>
				<Tooltip content="Slow" delayDuration={500}>
					{#snippet children(props)}<Button variant="secondary" {...props}>500ms delay</Button
						>{/snippet}
				</Tooltip>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable groups={apiReference} />
	</DocSection>
</DocPage>
