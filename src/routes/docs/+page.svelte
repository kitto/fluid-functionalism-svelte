<!-- Ours: the docs index. Upstream's (app/docs/page.tsx) introduces the React library. -->
<script lang="ts">
	import { fontWeights } from '#lib/font-weight.js';
	import { navComponents, navSystems } from '#lib/docs/nav.js';
</script>

<svelte:head>
	<title>Introduction · Fluid Functionalism for Svelte</title>
</svelte:head>

<div class="flex flex-col gap-8 px-6">
	<div>
		<h1
			class="text-site-display text-foreground leading-none mb-2"
			style:font-variation-settings={fontWeights.bold}
		>
			Introduction
		</h1>
		<p class="text-site-body text-muted-foreground">
			An unofficial Svelte 5 port of Fluid Functionalism, in progress. Not affiliated with Fluid
			Functionalism, MUI or the Base UI team.
		</p>
	</div>

	<section class="flex flex-col gap-6 text-site-body text-muted-foreground">
		<div class="flex flex-col gap-2">
			<h2
				class="text-site-title text-foreground"
				style:font-variation-settings={fontWeights.semibold}
			>
				Built with
			</h2>
			<ul class="flex list-disc flex-col gap-1 pl-5 marker:text-border">
				<li>shadcn-svelte</li>
				<li>@mattpilott/base-ui-svelte, a Svelte port of Base UI</li>
				<li>Motion</li>
				<li>Tailwind CSS v4</li>
				<li>Svelte 5</li>
			</ul>
		</div>
		<div class="flex flex-col gap-2">
			<h2
				class="text-site-title text-foreground"
				style:font-variation-settings={fontWeights.semibold}
			>
				Ported so far
			</h2>
			<p>
				{navSystems.length + navComponents.length} pages. Each component installs from this site's registry
				at <code class="font-mono text-site-caption text-foreground">/r</code>.
			</p>
		</div>
	</section>
</div>
