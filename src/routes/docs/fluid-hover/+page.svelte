<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: Code and UseList are snippets.
	// The demos exist to show the glide, so this page stays fluid whatever
	// the Hover setting says.
	import DocPage from '#lib/docs/doc-page.svelte';
	import HoverModeOverride from '#lib/docs/hover-mode-override.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import { hookOptions, hookReturn, highlightProps } from '#lib/docs/api/fluid-hover.js';
	import PlainVsFluidDemo from './plain-vs-fluid-demo.svelte';
	import ShowTheMathDemo from './show-the-math-demo.svelte';
	import AxesDemo from './axes-demo.svelte';
	import ListsDemo from './lists-demo.svelte';
	import CostDemo from './cost-demo.svelte';
</script>

<!-- Inline code chip used throughout the prose. -->
{#snippet code(text: string)}
	<code
		class="mx-1 rounded bg-[light-dark(#EBEBED,#2C2C2C)] px-1 py-0.5 text-site-caption text-foreground"
	>
		{text}
	</code>
{/snippet}

{#snippet useList(title: string, items: string[])}
	<div class="flex flex-col gap-2">
		<h2
			class="text-site-title leading-none text-foreground"
			style:font-variation-settings={fontWeights.semibold}
		>
			{title}
		</h2>
		<ul class="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground">
			{#each items as item (item)}
				<li class="pl-1 text-site-body text-muted-foreground">
					{item}
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

<svelte:head>
	<title>Fluid Hover · Fluid Functionalism for Svelte</title>
</svelte:head>

<HoverModeOverride mode="fluid">
	<DocPage
		title="Fluid Hover"
		slug="fluid-hover"
		description="Hover that glides from item to item under your cursor instead of blinking between them."
	>
		<DocSection title="Blink or glide">
			<p class="text-site-body text-muted-foreground">
				Watch both cursors. The left blinks off and on 9 times per pass, and each blink pulls your
				eye back to the list. The right glides once, and your eye stays on the task.
			</p>
			<PlainVsFluidDemo />
		</DocSection>

		<DocSection title="Show the math">
			<p class="text-site-body text-muted-foreground">
				By default the item under the pointer lights, and empty space puts the highlight out. Pass {@render code(
					'nearest',
				)} for 1 rule with no dead zones: the nearest dot wins. Flip the switch and that is the whole
				algorithm.
			</p>
			<ShowTheMathDemo />
		</DocSection>

		<DocSection title="3 axes">
			<p class="text-site-body text-muted-foreground">
				Menus, tabs, and card grids all feel the same under the cursor. With {@render code(
					'nearest',
				)}, pass {@render code('y')}, {@render code('x')}, or
				{@render code('xy')} to say how near is measured: down the list, across the strip, or to the closest
				card.
			</p>
			<AxesDemo />
		</DocSection>

		<DocSection title="When to split a list">
			<p class="text-site-body text-muted-foreground">
				Split at the divider. Rows that are alternatives to each other share 1 list, children
				included, and the highlight never crosses into the next one.
			</p>
			<ListsDemo />
		</DocSection>

		<DocSection title="What it costs">
			<p class="text-site-body text-muted-foreground">
				1 element, 1 transform, 1 loop per move. 200 rows below: hover and watch the meter.
			</p>
			<CostDemo />
		</DocSection>

		<!-- Two columns, no section title: the column headings carry it. Same
		     rhythm as a DocSection. -->
		<div class="grid gap-6 pt-6 sm:grid-cols-2">
			{@render useList('Use when', [
				'Everything in the list can be clicked: a menu, a list, tabs, a grid of links.',
				'The items sit close together.',
				'The items stay where they are while you look at them.',
			])}
			{@render useList('Skip when', [
				'A wrong click would hurt.',
				'Only some of the cards can be clicked.',
				'There is a lot of empty space around the items.',
				'Rows change place as you scroll.',
			])}
		</div>

		<DocSection title="Reduced motion">
			<p class="text-site-body text-muted-foreground">
				The highlight respects the OS setting on its own. Turn on reduced motion and the travel
				drops out: the highlight still fades in on the row under the pointer, it just stops sliding
				between rows. No {@render code('<MotionConfig>')} needed, so a copied component behaves the same
				in your app.
			</p>
		</DocSection>

		<DocSection title="Reference">
			<p class="text-site-body text-muted-foreground">
				{@render code('useFluidHover(() => container, options)')} picks, the highlight draws. Focus, roles,
				and focus rings stay with your rows.
			</p>
			<h3
				class="mt-2 text-site-subtitle text-foreground"
				style:font-variation-settings={fontWeights.semibold}
			>
				Options
			</h3>
			<PropsTable props={hookOptions} />
			<h3
				class="mt-6 text-site-subtitle text-foreground"
				style:font-variation-settings={fontWeights.semibold}
			>
				Returns
			</h3>
			<PropsTable props={hookReturn} />
			<h3
				class="mt-6 text-site-subtitle text-foreground"
				style:font-variation-settings={fontWeights.semibold}
			>
				FluidHoverHighlight
			</h3>
			<PropsTable props={highlightProps} />
			<p class="text-site-body text-muted-foreground">
				The highlight moves on a transform. Width and height only animate between items of different
				sizes.
			</p>
		</DocSection>
	</DocPage>
</HoverModeOverride>
