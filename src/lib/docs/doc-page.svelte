<!-- Ported from mickadesign/fluid-functionalism lib/docs/DocPage.tsx @ d26eb157 (DocPage) -->
<script lang="ts">
	// Svelte: the install prompt is a SvelteKit brief with a shadcn-svelte command
	// (install-prompt.ts), and it reads the site's address when it is copied: the site is
	// prerendered for whatever host serves it. One flavor, so the note says so instead of
	// pointing at a switch.
	// The prev/next arrows step through the pages this site has (nav.ts).
	import type { Snippet } from 'svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSizeVariant } from '#lib/size-context/index.js';
	import { useIcon } from '#lib/icon-context/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import { systemList } from './components.js';
	import { navOrder } from './nav.js';
	import CopyPromptButton from './copy-prompt-button.svelte';
	import { DUAL_FLAVOR_SLUGS, buildInstallPrompt } from './install-prompt.js';
	import { useHoverMode } from './hover-mode.svelte.js';

	interface DocPageProps {
		title: string;
		description: string | Snippet;
		/** A short paragraph under the description, read before the install. */
		intro?: string | Snippet;
		/** Slug used for prev/next navigation (must match a `componentList` entry). */
		slug?: string;
		/** Registry slug used for the auto-injected Installation snippet. Defaults to
		 *  the page's `systemList` entry, then to `slug`. */
		installSlug?: string | readonly string[];
		/** Set to false to skip the auto-injected Installation block (when the page provides its own). */
		showInstall?: boolean;
		/** Replaces the note under the install command. Defaults to the page's `systemList` entry. */
		installNote?: string;
		/** Replaces the generated install brief, for a page whose install is not a
		 *  registry item (the skill page installs an agent skill). Svelte: may be a
		 *  function of the site's address, read when it is copied. */
		installPrompt?: string | ((site: string) => string);
		/** Runs after the install prompt is copied, e.g. for analytics. */
		onInstallCopy?: () => void;
		children: Snippet;
	}

	let {
		title,
		description,
		intro,
		slug,
		installSlug: installSlugProp,
		showInstall = true,
		installNote: installNoteProp,
		installPrompt,
		onInstallCopy,
		children,
	}: DocPageProps = $props();

	const system = $derived(systemList.find((s) => s.slug === slug));
	const installSlug = $derived(installSlugProp ?? system?.installSlug ?? slug);
	const installNote = $derived(installNoteProp ?? system?.installNote);
	const arrowRight = useIcon('arrow-right');
	const hover = useHoverMode();
	// Square buttons have no provider-following value, so the prev/next arrows
	// derive their step explicitly (see /docs/sizes).
	const sizeVariant = useSizeVariant();
	const iconSize = $derived(sizeVariant() === 'compact' ? 'icon-compact' : 'icon');

	const currentIndex = $derived(slug ? navOrder.findIndex((c) => c.slug === slug) : -1);
	// The first doc page steps back to the Changelog, which sits between the
	// Introduction and the systems in the sidebar.
	const prev = $derived(
		currentIndex > 0
			? { href: `/docs/${navOrder[currentIndex - 1].slug}`, name: navOrder[currentIndex - 1].name }
			: currentIndex === 0
				? { href: '/changelog', name: 'Changelog' }
				: null,
	);
	const next = $derived(
		currentIndex >= 0 && currentIndex < navOrder.length - 1 ? navOrder[currentIndex + 1] : null,
	);
</script>

{#snippet text(value: string | Snippet)}
	{#if typeof value === 'string'}{value}{:else}{@render value()}{/if}
{/snippet}

<div class="flex flex-col gap-8 px-6">
	<div>
		<!-- The title and the arrows share a row, centered on each other; the
		     description runs full width below them. -->
		<div class="flex items-center justify-between gap-4">
			<!-- Page chrome rides the type-scale roles (see /docs/sizes):
			     display for the h1, body for the description. -->
			<h1
				class="text-site-display text-foreground leading-none"
				style:font-variation-settings={fontWeights.bold}
			>
				{title}
			</h1>
			{#if slug}
				{@const ArrowRight = arrowRight()}
				<!-- -my-2: the 36px buttons (28px compact) overhang the title's
				     line box instead of stretching the row, so the description
				     stays 8px under the title at every size. -->
				<div class="flex items-center gap-1 shrink-0 -my-2">
					<!-- Prev and next share one gliding tooltip. -->
					<TooltipGroup>
						{#if prev}
							<Tooltip content={prev.name} shortcut="←">
								{#snippet children(props)}
									<Button
										{...props}
										render="a"
										href={prev.href}
										variant="ghost"
										size={iconSize}
										aria-label="Previous: {prev.name}"
									>
										<ArrowRight class="rotate-180" />
									</Button>
								{/snippet}
							</Tooltip>
						{:else}
							<Button variant="ghost" size={iconSize} disabled aria-label="No previous component">
								<ArrowRight class="rotate-180" />
							</Button>
						{/if}
						{#if next}
							<Tooltip content={next.name} shortcut="→">
								{#snippet children(props)}
									<Button
										{...props}
										render="a"
										href="/docs/{next.slug}"
										variant="ghost"
										size={iconSize}
										aria-label="Next: {next.name}"
									>
										<ArrowRight />
									</Button>
								{/snippet}
							</Tooltip>
						{:else}
							<Button variant="ghost" size={iconSize} disabled aria-label="No next component">
								<ArrowRight />
							</Button>
						{/if}
					</TooltipGroup>
				</div>
			{/if}
		</div>
		<p class="mt-2 text-site-body text-muted-foreground">{@render text(description)}</p>
		{#if intro}
			<p class="mt-4 text-site-body text-muted-foreground">{@render text(intro)}</p>
		{/if}
	</div>
	{#if slug && showInstall && installSlug}
		<!-- Two columns: title with its note on the left, the copy button
		     vertically centered on the right. The note wraps plainly (no
		     balance) so its lines run up to the button instead of leaving a
		     wide gap beside it on narrow screens. -->
		<div class="flex items-center justify-between gap-4">
			<div class="flex min-w-0 flex-col gap-2">
				<h2
					class="text-site-title text-foreground leading-none"
					style:font-variation-settings={fontWeights.semibold}
				>
					Installation
				</h2>
				<p class="text-site-body text-muted-foreground">
					{installNote ??
						(typeof installSlug === 'string' && DUAL_FLAVOR_SLUGS.has(installSlug)
							? 'Base UI flavor.'
							: 'One prompt for your coding agent: install command, usage, props.')}
				</p>
			</div>
			<CopyPromptButton
				prompt={() =>
					installPrompt === undefined
						? buildInstallPrompt({
								slug: slug!,
								installSlug,
								site: window.location.origin,
								hover: hover(),
							})
						: typeof installPrompt === 'function'
							? installPrompt(window.location.origin)
							: installPrompt}
				onCopy={onInstallCopy}
			/>
		</div>
	{/if}
	{@render children()}
</div>
