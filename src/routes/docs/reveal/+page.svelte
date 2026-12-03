<!-- Ported from mickadesign/fluid-functionalism app/docs/reveal/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// The Reveal page is the source the rest follows. When its content, values,
	// or classes change, update in the same change:
	//  - skills/fluid-functionalism/references/custom-motion.md, "Page reveals"
	//  - skills/fluid-functionalism/SKILL.md, the "Page reveals are 1 class" rule
	//  - lib/docs/prompt-entries.ts `reveal` (then `node scripts/build-skill-craft.mjs`)
	//  - lib/docs/api/reveal.ts (reference tables; values derive from the presets)
	//  - motion-guidelines.md, "Page reveals"
	//  - values: lib/reveal/presets.ts, then `npm run reveal-css` regenerates
	//    app/globals.css and the `reveal` registry item (tests/reveal.test.ts)
	//  - the Showcase (app/page.tsx + app/components/bento-grid.tsx) runs on
	//    reveal-landing-subtle and reveal-scroll: check it still reads right
	//
	// Svelte: Subtitle and List are snippets of this page. Each list's items are 1 snippet of
	// `<li>`s, which share the class upstream puts on each item.
	import type { Snippet } from 'svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import Code from '#lib/docs/code.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import { apiReference } from '#lib/docs/api/reveal.js';
	import PresetDemo from './preset-demo.svelte';

	const li = 'pl-1 text-site-body text-muted-foreground';
</script>

{#snippet subtitle(text: string)}
	<h3
		class="mt-2 text-site-subtitle text-foreground"
		style:font-variation-settings={fontWeights.semibold}
	>
		{text}
	</h3>
{/snippet}

{#snippet list(title: string, items: Snippet)}
	<div class="flex flex-col gap-2">
		<h2
			class="text-site-title leading-none text-foreground"
			style:font-variation-settings={fontWeights.semibold}
		>
			{title}
		</h2>
		<ul class="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground">
			{@render items()}
		</ul>
	</div>
{/snippet}

{#snippet setUp()}
	<li class={li}>Put everything on screen at first paint in the hero, product shot included.</li>
	<li class={li}>Keep the header, sidebar, and footer outside the container.</li>
	<li class={li}>
		In a grid, add <Code>reveal-scroll</Code> to each card, and again inside it so its content follows,
		like the Showcase.
	</li>
	<li class={li}>
		Clip with <Code>overflow: clip</Code>, not <Code>hidden</Code>, around anything that reveals on
		scroll.
	</li>
{/snippet}

{#snippet builtIn()}
	<li class={li}>
		Just CSS: nothing to load, nothing to hydrate. Landing steps ride <Code>spring.slow</Code>,
		product steps <Code>spring.moderate</Code>, and scroll steps follow the scroll.
	</li>
	<li class={li}>Cards already on screen at load play right after the hero.</li>
	<li class={li}>Browsers without scroll timelines show every section in place.</li>
	<li class={li}>
		Reduced motion keeps the fades and stops the rise, scale, scroll motion, and pulse.
	</li>
{/snippet}

<DocPage
	title="Reveal"
	slug="reveal"
	description="1 class reveals a whole page, on load and on scroll."
>
	<DocSection title="Landing">
		<p class="text-site-body text-muted-foreground">
			2 modes, default and subtle, for a page read once: each section arrives as the reader reaches
			it, so the page tells its story in order. Add <Code>reveal-landing</Code> or
			<Code>reveal-landing-subtle</Code> to its container.
		</p>
		<PresetDemo preset="Landing" />
	</DocSection>

	<DocSection title="Product">
		<p class="text-site-body text-muted-foreground">
			2 modes, default and subtle, for the app people come back to: the screen settles in once and
			nothing moves on scroll, so the 10th visit stays as calm as the first. Add
			<Code>reveal-product</Code> or <Code>reveal-product-subtle</Code> to its main column.
		</p>
		<PresetDemo preset="Product" />
		<p class="text-site-body text-muted-foreground">
			Slow data shows shadcn's <Code>Skeleton</Code> in the library's loading fill,
			<Code>bg-hover</Code>. Wrap it and the real block in <Code>reveal-swap</Code>, and add
			<Code>reveal-items</Code> to both for rows one by one.
		</p>
	</DocSection>

	<!-- Two columns, no section title: the column headings carry it, as on
	     the Fluid Hover page. -->
	<div class="grid gap-6 pt-6 sm:grid-cols-2">
		{@render list('Set it up', setUp)}
		{@render list('Built in', builtIn)}
	</div>

	<DocSection title="Reference">
		{#each apiReference as table (table.title)}
			{@render subtitle(table.title)}
			<PropsTable props={table.props} />
		{/each}
	</DocSection>
</DocPage>
