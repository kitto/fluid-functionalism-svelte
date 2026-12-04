<!-- Ported from mickadesign/fluid-functionalism lib/docs/heading-font.tsx @ 6c7bfa59 (HeadingFontProvider) -->
<script lang="ts">
	/**
	 * Docs-site-only: the font of the site's headings, set from the right panel
	 * or F. The choice lives on `<html data-font>` (app.css swaps the family
	 * from there) and in the `ff_font` cookie; app.html's head script reads it
	 * back, so the first paint already has it.
	 */
	import { untrack, type Snippet } from 'svelte';
	import { HEADING_FONTS, headingFontCookie, type HeadingFont } from './site-settings.js';
	import { setHeadingFontContext } from './heading-font.svelte.js';

	let { defaultFont, children }: { defaultFont: HeadingFont; children: Snippet } = $props();

	let font = $state(untrack(() => defaultFont));

	function apply(next: HeadingFont) {
		font = next;
		document.documentElement.dataset.font = next;
		document.cookie = headingFontCookie(next);
	}

	setHeadingFontContext({
		get font() {
			return font;
		},
		// Svelte: no custom family yet (see heading-font.svelte.ts).
		fonts: HEADING_FONTS.filter((f) => f !== 'custom'),
		setFont: (next: HeadingFont) => {
			if (next !== 'custom') apply(next);
		},
	});
</script>

{@render children()}
