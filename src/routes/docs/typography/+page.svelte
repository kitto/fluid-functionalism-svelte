<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the prose helpers (Code, P, Rule, H3, ExternalLink) are snippets here, and the
	// demos are components beside this page.
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import TypesetEditor from '#lib/docs/typeset-editor.svelte';
	import { markdownSample } from '#lib/docs/typeset-sample.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { cn } from '#lib/utils.js';
	import TypeScaleSpecimen from './type-scale-specimen.svelte';
	import HeadingFontDemo from './heading-font-demo.svelte';
	import GapTable from './gap-table.svelte';
	import WeightOpszDemo from './weight-opsz-demo.svelte';
	import NumbersDemo from './numbers-demo.svelte';
	import TrimDemo from './trim-demo.svelte';
	import WrapDemo from './wrap-demo.svelte';
</script>

<svelte:head>
	<title>Typography · Fluid Functionalism for Svelte</title>
</svelte:head>

<!-- Inline code chip used throughout the prose. -->
{#snippet code(text: string)}
	<code
		class="mx-1 rounded bg-[light-dark(#EBEBED,#2C2C2C)] px-1 py-0.5 text-site-caption text-foreground"
		>{text}</code
	>
{/snippet}

<!-- A titled part inside a section, styled like the surfaces page's. The
     negative margin tucks its line against it (8px), as with a section title. -->
{#snippet h3(text: string, className?: string)}
	<h3
		class={cn('-mb-2 text-site-subtitle text-foreground', className)}
		style:font-variation-settings={fontWeights.semibold}
	>
		{text}
	</h3>
{/snippet}

<!-- A link off the site, opened in a new tab. -->
{#snippet externalLink(href: string, text: string)}
	<a {href} target="_blank" rel="noreferrer" class="text-foreground underline underline-offset-4"
		>{text}</a
	>
{/snippet}

{#snippet rules(items: string[])}
	<ul class="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground">
		{#each items as item (item)}
			<li class="pl-1 text-site-body text-muted-foreground">{item}</li>
		{/each}
	</ul>
{/snippet}

<DocPage
	title="Typography"
	slug="typography"
	description="Bold rules that create consistency across the whole component library."
	intro="Typography is hard. Every style you add makes it clunkier, so building this page was mostly cutting and refactoring until only the essential rules remained. Those rules power every component in the library, and each one is simple. Defining them and applying them on every surface is what makes it hard. Good rules hold every kind of component, and every component holds to them. Enjoy!"
>
	<DocSection title="5 rules">
		<ul class="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground">
			<li class="pl-1 text-site-body text-muted-foreground">
				5 styles for the whole site, from page titles to captions.
			</li>
			<li class="pl-1 text-site-body text-muted-foreground">
				3 weights: regular for text, semibold for headings and selected items, bold for page titles.
			</li>
			<li class="pl-1 text-site-body text-muted-foreground">
				2 text colors: foreground and muted.
			</li>
			<li class="pl-1 text-site-body text-muted-foreground">
				1 font family: {@render externalLink('https://rsms.me/inter/', 'Inter Variable 4.0')}.
				Headings can switch to {@render externalLink('https://vercel.com/font', 'Geist Serif')} or any
				Google Fonts family.
			</li>
			<li class="pl-1 text-site-body text-muted-foreground">1 paragraph style.</li>
		</ul>
	</DocSection>

	<DocSection title="5 no-gos">
		{@render rules([
			'No uppercase: hierarchy comes from size and weight.',
			"No letter-spacing: handled with Inter's optical sizing.",
			'No eyebrows: a section starts with its title.',
			'No difference with markdown: it uses the same styles and colors as everything else.',
			"No opacity for text: it's foreground or muted, never a faded step of them.",
		])}
	</DocSection>

	<DocSection title="The scale">
		<p class="text-site-body text-muted-foreground">
			5 styles, each a size and a line height. Press{@render code('S')}for compact.
		</p>
		<TypeScaleSpecimen />
	</DocSection>

	<DocSection title="Heading font">
		<p class="text-site-body text-muted-foreground">
			3 choices for headings: Inter, Geist Serif, or any Google Fonts family. Geist Serif runs the
			display style 4px larger, in its one Regular cut. Press{@render code('F')}to cycle.
		</p>
		<HeadingFontDemo />
	</DocSection>

	<DocSection title="Markdown">
		<p class="text-site-body text-muted-foreground">
			Markdown gets the same 5 styles, to-dos and tables included.
		</p>
		<TypesetEditor content={markdownSample} label="Markdown sample" />
	</DocSection>

	<DocSection title="Spacing">
		<p class="text-site-body text-muted-foreground">
			Space only goes above a block, so streaming text never shifts.
		</p>
		<GapTable />
	</DocSection>

	<DocSection title="5 tweaks">
		<p class="text-site-body text-muted-foreground">
			Small details that keep text still, snug in its box, and evenly wrapped.
		</p>

		{@render h3('Weight without reflow', 'mt-2')}
		<p class="text-site-body text-muted-foreground">
			Each weight carries its own optical size, so semibold labels keep their width. Idea from {@render externalLink(
				'https://x.com/lochieaxon/status/2061631101999968701',
				'@lochieaxon',
			)}.
		</p>
		<WeightOpszDemo />

		{@render h3('Steady numbers', 'mt-6')}
		<p class="text-site-body text-muted-foreground">
			Changing numbers use{@render code('tabular-nums')}so every digit is the same width and the
			words after them hold still.
		</p>
		<NumbersDemo />

		{@render h3('Trimmed labels', 'mt-6')}
		<p class="text-site-body text-muted-foreground">
			Labels use{@render code('text-box: trim-both cap alphabetic')}so the padding you set is the
			space you see. Idea from {@render externalLink(
				'https://interfaces.dev/magazine/issues/working-with-type',
				'@jakubkrehel',
			)}.
		</p>
		<TrimDemo />

		{@render h3('Balanced headings', 'mt-6')}
		<p class="text-site-body text-muted-foreground">
			Headings use{@render code('text-wrap: balance')}so their lines come out even.
		</p>
		<WrapDemo kind="balance" />

		{@render h3('Pretty paragraphs', 'mt-6')}
		<p class="text-site-body text-muted-foreground">
			Paragraphs use{@render code('text-wrap: pretty')}so none ends on a lone word.
		</p>
		<WrapDemo kind="pretty" />
	</DocSection>
</DocPage>
