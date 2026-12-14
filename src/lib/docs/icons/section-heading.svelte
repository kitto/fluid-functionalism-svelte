<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (SectionHeading) -->
<script lang="ts">
	/** A section's display headline and its one paragraph, across the grid. The
	 *  headline runs the grid's width: one line where the page is wide enough. */
	import type { Snippet } from 'svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSectionsStyle } from './sections.svelte.js';

	let { id, title, children }: { id?: string; title: string | Snippet; children?: Snippet } =
		$props();

	const docs = useSectionsStyle() === 'docs';
</script>

{#snippet heading()}
	{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
{/snippet}

{#if docs}
	<!-- A doc page's section heading: the page title's style (DocPage's h1, the
	     display role in bold) as an h2, and a body line; 80px of padding after
	     the tiles above, 40px on the page's first. -->
	<div {id} class="flex scroll-mt-6 flex-col gap-2 pt-20 first:pt-10 md:col-span-2">
		<h2
			class="text-site-display text-foreground leading-none"
			style:font-variation-settings={fontWeights.bold}
		>
			{@render heading()}
		</h2>
		{#if children}<p class="text-site-body text-muted-foreground">{@render children()}</p>{/if}
	</div>
{:else}
	<div {id} class="@container flex scroll-mt-6 flex-col items-start gap-4 pb-4 pt-40 md:col-span-2">
		<h2
			class="font-heading-display text-[28px] leading-[1.1] text-foreground [text-wrap:balance] @md:text-[34px] @2xl:text-[40px]"
			style:font-variation-settings={fontWeights.semibold}
		>
			{@render heading()}
		</h2>
		{#if children}<p
				class="max-w-[56ch] text-[15px] leading-[1.6] text-muted-foreground [text-wrap:pretty]"
			>
				{@render children()}
			</p>{/if}
	</div>
{/if}
