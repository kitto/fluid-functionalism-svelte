<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ 6c7bfa59 (HeadingFontDemo, keepInPlace) -->
<script lang="ts" module>
	/** Runs a change that resizes the page above `el` (a heading font swap
	 *  grows the title and the scale specimen), then scrolls by however far
	 *  `el` moved, so what was clicked stays under the pointer. Scroll
	 *  anchoring is off meanwhile: it picks some other anchor and adds its own
	 *  shift on top. Corrects again once the new face has loaded, as the
	 *  fallback's metrics differ. */
	function keepInPlace(el: HTMLElement | null, change: () => void) {
		if (!el) return change();
		const root = document.documentElement;
		const top = el.getBoundingClientRect().top;
		const settle = () => {
			const moved = el.getBoundingClientRect().top - top;
			if (moved !== 0) window.scrollBy(0, moved);
		};
		root.style.overflowAnchor = 'none';
		change();
		// Svelte: the swap reaches the DOM in this tick for <html data-font>, but the
		// components restyled by it (the specimen's numbers) settle after a flush.
		flushSync();
		settle();
		// Skipped if the visitor scrolled meanwhile: the page is theirs again.
		const scrollY = window.scrollY;
		void document.fonts.ready.then(() => {
			if (window.scrollY === scrollY) settle();
			requestAnimationFrame(() => root.style.removeProperty('overflow-anchor'));
		});
	}
</script>

<script lang="ts">
	/** The heading font switch: the same global setting as the right panel, so
	 *  picking here also restyles every heading on the page. The third tab is
	 *  the custom Google Fonts family: picked once through Browse, it stays,
	 *  with its heading weight beside Browse. */
	import { flushSync } from 'svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import HeadingWeightSelect from '#lib/docs/heading-weight-select.svelte';
	import { headingFontLabel, useHeadingFont } from '#lib/docs/heading-font.svelte.js';
	import { HEADING_FONTS } from '#lib/docs/site-settings.js';

	const headingFont = useHeadingFont();
	let rowRef = $state<HTMLDivElement | null>(null);
</script>

<ComponentPreview hideHeader>
	<div class="flex w-full flex-col gap-6">
		<div bind:this={rowRef} class="flex flex-wrap items-center justify-between gap-2">
			<Tabs
				selectedIndex={HEADING_FONTS.indexOf(headingFont.font)}
				onSelect={(i) => keepInPlace(rowRef, () => headingFont.setFont(HEADING_FONTS[i]))}
				idPrefix="heading-font-tabs"
				aria-label="Heading font"
			>
				{#each HEADING_FONTS as f, i (f)}
					<TabsItem index={i} label={headingFontLabel(f, headingFont.custom)} />
				{/each}
			</Tabs>
			<div class="flex items-center gap-1">
				<HeadingWeightSelect triggerClassName="min-w-0 w-auto" />
				<Button variant="secondary" size="sm" onclick={headingFont.browse}>
					Browse Google Fonts
				</Button>
			</div>
		</div>
		<div class="flex flex-col gap-2">
			<h3
				class="text-site-display text-foreground"
				style:font-variation-settings={fontWeights.bold}
			>
				Getting started
			</h3>
			<h3
				class="text-site-title text-foreground"
				style:font-variation-settings={fontWeights.semibold}
			>
				Install the components you need
			</h3>
			<p class="text-site-body text-muted-foreground">
				Body text stays in Inter, so only the hierarchy changes voice.
			</p>
		</div>
	</div>
</ComponentPreview>
