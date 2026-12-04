<!-- Ported from mickadesign/fluid-functionalism app/components/bento-card.tsx @ 6c7bfa59 (BentoCard) -->
<script lang="ts">
	/**
	 * Svelte: no `animateLayout`. Upstream FLIPs a card when the grid re-slots it at a
	 * breakpoint (framer's `layout`); this port has no layout animation yet, so the re-slot
	 * snaps.
	 */
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { Badge } from '#lib/components/ui/badge/index.js';

	interface BentoCardProps {
		slug: string;
		name: string;
		isNew?: boolean;
		/** Overrides the stage's padding for a preview that needs a taller window.
		 *  Rows are pinned at 300px (`grid-auto-rows`), so a preview can only be
		 *  shown more fully by spending less of that height on padding. */
		previewClassName?: string;
		/** Optional control pinned to the preview area's bottom-right corner —
		 *  the /demo page puts the playground pen menu here. Rendered outside the
		 *  (possibly scaled) preview content so it keeps its natural size. */
		action?: Snippet;
		class?: string;
		style?: string;
		children: Snippet;
	}

	let {
		slug,
		name,
		isNew,
		action,
		class: extraClassName,
		previewClassName,
		style,
		children,
	}: BentoCardProps = $props();

	// Sharp squares the card and its footer; rounded and pill keep 12px.
	const shape = useShape();
	const sharp = $derived(shape.variant === 'sharp');
	// No click-to-focus wiring here. Previously a mousedown on empty space
	// inside the card routed focus to the preview's first interactive element
	// (so the user could keyboard-drive the demo afterwards). In practice it
	// caused unintended visual focus state on the first item — the
	// checked-state on radios, the selected tab on Tabs, the open
	// accordion section, etc. — making cards look "primed" the moment a user
	// clicked anywhere in them. Now clicking only focuses what the user
	// actually clicked; Tab still routes into the card naturally.
</script>

{#snippet footerLabel()}
	<div class="flex items-center gap-2">
		<span
			class={cn(
				'text-site-body text-muted-foreground transition-colors duration-80',
				slug && 'group-hover/link:text-foreground',
			)}
			style:font-variation-settings={fontWeights.normal}
		>
			{name}
		</span>
		{#if isNew}
			<Badge variant="dot" color="accent" size="sm">New</Badge>
		{/if}
	</div>
{/snippet}

<!-- No unnamed `group` here — many of the components rendered inside
     (Button, Select, InputCopy, …) use Tailwind's unnamed `group-hover:`
     for their own hover styling. Tailwind's `.group-hover:` matches the
     nearest *any* `.group` ancestor, so an unnamed group on the card
     would fire every inner button's hover state at once whenever the
     card itself was hovered. The footer link below uses a NAMED
     `group/link`, which is properly scoped.
     overflow-clip, not -hidden: hidden makes the card a scroll
     container, which would capture the view() timeline of the
     reveal-scroll content inside it on the Showcase. -->
<div
	class={cn(
		'relative flex flex-col border overflow-clip outline-none transition-[shadow,border-color] duration-80 bento-card-border',
		sharp ? 'rounded-[1px]' : 'rounded-xl',
		extraClassName,
	)}
	{style}
>
	<!-- Keys typed in the tile reach its component, not the site's shortcuts. -->
	<div
		data-keyboard-scope=""
		class={cn('flex-1 min-h-0 flex items-center justify-center px-6 py-16', previewClassName)}
	>
		{@render children()}
	</div>

	<!-- Footer row: the name (a link to the docs when `slug` is set) on the
	     left, the optional action pinned to the right.

	     The link spans the FULL row so its hover fill runs the whole footer
	     edge-to-edge; the action is layered on top of it, absolutely
	     positioned, rather than sitting beside it as a flex sibling. It has to
	     stay outside the anchor — a button nested in an anchor is invalid
	     markup, and a click on the pen must not navigate — so overlaying is
	     what buys the link its full width. -->
	<div class="relative shrink-0 border-t border-border/40">
		{#if slug}
			<a
				href="/docs/{slug}"
				aria-label="View {name} documentation"
				class={cn(
					'group/link flex items-center gap-2 px-4 py-3 transition-colors duration-80 hover:bg-hover outline-none focus-visible:shadow-[inset_0_0_0_1px_var(--focus-ring,#6B97FF)]',
					sharp ? 'rounded-b-[1px]' : 'rounded-b-xl',
				)}
			>
				{@render footerLabel()}
			</a>
		{:else}
			<div class="flex items-center gap-2 px-4 py-3">{@render footerLabel()}</div>
		{/if}
		{#if action}
			<div class="absolute inset-y-0 right-2 z-10 flex items-center">
				{@render action()}
			</div>
		{/if}
	</div>
</div>
