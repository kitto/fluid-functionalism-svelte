<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ d26eb157 (AxesDemo) -->
<script lang="ts">
	// Svelte: AxisBlock is the snippet below. Upstream draws Radix's Tabs here; this one draws
	// the Base UI flavor, the only one ported.
	import type { Snippet } from 'svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import { Dropdown } from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import {
		Card,
		CardGroup,
		CardHeader,
		CardTitle,
		CardDescription,
	} from '#lib/components/ui/card/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import { CARD_ITEMS, ROWS, TAB_ITEMS } from './demos.js';
	import { AXES_CODE } from './code.js';

	let tab = $state(0);
</script>

{#snippet axisBlock(axis: string, hint: string, children: Snippet)}
	<div class="flex flex-col gap-3">
		<div class="flex items-baseline gap-2">
			<code
				class="font-mono text-site-caption text-foreground"
				style:font-variation-settings={fontWeights.semibold}
			>
				axis=&quot;{axis}&quot;
			</code>
			<span class="text-site-caption text-muted-foreground">{hint}</span>
		</div>
		{@render children()}
	</div>
{/snippet}

{#snippet tabs()}
	<Tabs selectedIndex={tab} onSelect={(i) => (tab = i)} aria-label="Folders">
		{#each TAB_ITEMS as label, i (label)}
			<TabsItem index={i} {label} />
		{/each}
	</Tabs>
{/snippet}

{#snippet menu()}
	<div class="w-56">
		<Dropdown aria-label="Folders">
			{#each ROWS as label, i (label)}
				<MenuItem index={i} {label} />
			{/each}
		</Dropdown>
	</div>
{/snippet}

{#snippet cards()}
	<CardGroup columns={2} border="outlined" separated>
		{#each CARD_ITEMS as item (item.title)}
			<!-- A card only joins the highlight when it can be clicked. -->
			<Card onclick={() => {}}>
				<CardHeader>
					<CardTitle>{item.title}</CardTitle>
					<CardDescription>{item.description}</CardDescription>
				</CardHeader>
			</Card>
		{/each}
	</CardGroup>
{/snippet}

<ComponentPreview code={AXES_CODE} padding="responsive">
	<div class="flex w-full max-w-md flex-col gap-8">
		{@render axisBlock('x', 'strips: tabs', tabs)}
		{@render axisBlock('y', 'lists: menus, tables, radios', menu)}
		{@render axisBlock('xy', 'grids: card groups', cards)}
	</div>
</ComponentPreview>
