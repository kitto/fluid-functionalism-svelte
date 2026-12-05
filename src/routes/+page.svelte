<!-- Ported from mickadesign/fluid-functionalism app/page.tsx @ 6c7bfa59 (Page) -->
<script lang="ts">
	/**
	 * Svelte: no Copy install prompt (StarterPromptButton) yet: the starter prompt installs
	 * upstream's Next.js starter, which this port has no SvelteKit twin for yet.
	 */
	import { componentList } from '#lib/docs/components.js';
	import BentoGrid from '#lib/site/bento-grid.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useIcon } from '#lib/icon-context/index.js';
	import { useSizeVariant } from '#lib/size-context/index.js';

	const arrowRight = useIcon('arrow-right');
	// Square icon buttons follow the site-wide size step (see /docs/sizes).
	const sizeVariant = useSizeVariant();
	const iconSize = $derived(sizeVariant() === 'compact' ? 'icon-compact' : 'icon');
	const ArrowRight = $derived(arrowRight());
</script>

<svelte:head>
	<title>Fluid Functionalism for Svelte</title>
</svelte:head>

<!-- reveal-landing-subtle, a preset the Reveal page documents: the hero
     plays on load, and each tile rises on scroll (reveal-scroll, set in
     BentoGrid). A value changed on /docs/reveal changes here too. -->
<div class="reveal-landing-subtle mt-12 lg:mt-0">
	<div class="w-full max-w-[680px] mx-auto py-20 sm:py-28 px-6">
		<!-- The title and the arrows share a row, as on every docs page; the
		     description and the buttons run full width under them, so a
		     phone keeps each button on one line. -->
		<div class="flex items-center justify-between gap-4">
			<h1
				class="text-site-display text-foreground leading-none"
				style:font-variation-settings={fontWeights.bold}
			>
				Fluid Functionalism
			</h1>
			<!-- -my-2: the buttons overhang the title's line box instead of
			     stretching the row. -->
			<div class="flex items-center gap-1 shrink-0 -my-2">
				<Button variant="ghost" size={iconSize} disabled aria-label="No previous page">
					<ArrowRight class="rotate-180" />
				</Button>
				<Tooltip content="Introduction" shortcut="→">
					{#snippet children(props)}
						<Button
							{...props}
							render="a"
							href="/docs"
							variant="ghost"
							size={iconSize}
							aria-label="Next: Introduction"
						>
							<ArrowRight />
						</Button>
					{/snippet}
				</Tooltip>
			</div>
		</div>
		<p class="mt-2 text-site-body text-muted-foreground">
			Refined UI components with satisfying hover.
		</p>
		<!-- flex-wrap: a narrow screen moves a whole button down; a label
		     never breaks (Button is whitespace-nowrap). -->
		<div class="mt-4 flex flex-wrap items-center gap-2">
			<Button render="a" href="/docs" variant="secondary" size="sm">Learn more</Button>
			<!-- The demo is a desktop stage: phones skip the button. -->
			<Button render="a" href="/demo" variant="ghost" size="sm" class="max-sm:hidden"
				>See demo</Button
			>
		</div>
	</div>
	<div class="w-full max-w-[1200px] mx-auto px-6 pb-16">
		<BentoGrid components={componentList} />
	</div>
</div>
