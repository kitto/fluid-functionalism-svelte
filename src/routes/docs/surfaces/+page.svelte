<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the demos are components beside this page, the code samples are Svelte
	// (code.ts), and the problem and invite dialogs share one shell.
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import { useThemeContext } from '#lib/site/theme-context.svelte.js';
	import ProblemDemo from './problem-demo.svelte';
	import TokensDemo from './tokens-demo.svelte';
	import SubstrateDemo from './substrate-demo.svelte';
	import ElevatedDemo from './elevated-demo.svelte';
	import ElevationStackDemo from './elevation-stack-demo.svelte';
	import InviteDialogDemo from './invite-dialog-demo.svelte';
	import ColorPickerDemo from './color-picker-demo.svelte';

	const theme = useThemeContext();
</script>

<svelte:head>
	<title>Surfaces · Fluid Functionalism for Svelte</title>
</svelte:head>

<!-- Theme-switch links (used in the intro copy) -->
{#snippet themeLink(mode: 'dark' | 'light', label: string)}
	<button
		type="button"
		onclick={() => theme.setTheme(mode)}
		class="underline decoration-dotted underline-offset-2 hover:text-foreground transition-colors cursor-pointer"
	>
		{label}
	</button>
{/snippet}

{#snippet description()}
	Eight surface levels that nest. Components read their substrate from context and lift relative to
	it, so popovers, dropdowns, and dialogs stay visible at any depth — in both {@render themeLink(
		'light',
		'light',
	)} and {@render themeLink('dark', 'dark')} mode.
{/snippet}

{#snippet subtitle(text: string, className: string)}
	<h3
		class="text-site-subtitle text-foreground {className}"
		style:font-variation-settings={fontWeights.semibold}
	>
		{text}
	</h3>
{/snippet}

<DocPage title="Surfaces" slug="surfaces" {description}>
	<DocSection title="The problem">
		<div class="flex flex-col gap-3 text-site-body text-muted-foreground">
			<p>
				In light mode, we use shadow behind white surfaces to signify elevation. In dark mode, we
				use progressively lighter backgrounds instead.
			</p>
			<p>
				But traditional components have a fixed background — a dropdown often ends up the same color
				as the dialog it sits in. That makes your interface look like this:
			</p>
		</div>
		<ProblemDemo />
	</DocSection>

	<DocSection title="The solution">
		<div class="flex flex-col gap-3 text-site-body text-muted-foreground">
			<p>Three pieces: tokens, substrate context, and the primitive.</p>
		</div>

		{@render subtitle('Tokens', 'mt-2')}
		<p class="text-site-body text-muted-foreground">
			Eight bg/shadow pairs. Light mode flattens to white after step 2 (shadow alone carries
			elevation). Dark mode keeps adding white-opacity plus a layered shadow recipe.
		</p>
		<TokensDemo />

		{@render subtitle('Substrate', 'mt-6')}
		<p class="text-site-body text-muted-foreground">
			Each container knows its own level and tells whatever opens inside. A popover on the page and
			the same popover inside a dialog both end up at the right depth, without anything passed
			between them.
		</p>
		<SubstrateDemo />

		{@render subtitle('Elevated', 'mt-6')}
		<p class="text-site-body text-muted-foreground">
			Wrap a panel and the background settles at the level it belongs to. The shadow doesn't change,
			so a popover still reads as a popover three layers down.
		</p>
		<ElevatedDemo />

		{@render subtitle('Move through levels', 'mt-6')}
		<p class="text-site-body text-muted-foreground">
			Drag both knobs to choose which slice of the ladder to nest. Each layer lifts a single step
			off the one it sits in — whether you span two levels or all eight.
		</p>
		<ElevationStackDemo />
	</DocSection>

	<DocSection title="Examples">
		{@render subtitle('Invite dialog', '')}
		<p class="text-site-body text-muted-foreground">
			Dialog at surface 5, role picker at surface 7 — no props passed between them.
		</p>
		<InviteDialogDemo />

		{@render subtitle('Color picker', 'mt-6')}
		<p class="text-site-body text-muted-foreground">
			The format dropdown sits one level above the picker panel.
		</p>
		<ColorPickerDemo />
	</DocSection>
</DocPage>
