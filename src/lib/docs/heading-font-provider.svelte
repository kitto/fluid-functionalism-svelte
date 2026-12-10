<!-- Ported from mickadesign/fluid-functionalism lib/docs/heading-font.tsx @ d26eb157 (HeadingFontProvider) -->
<script lang="ts">
	/**
	 * Docs-site-only: the font of the site's headings, set from the right panel,
	 * the typography page, or F. The choice lives on `<html data-font>`
	 * (app.css swaps the family from there) and in the `ff_font` cookie; a
	 * custom Google Fonts family also sets `--font-custom` on <html> and the
	 * `ff_font_custom` cookie. Mounts the Google Fonts picker.
	 * Svelte: the site is prerendered, so app.html's head script paints a saved
	 * built-in font and SettingsRestore hands back a saved custom family
	 * (`restore`) once the catalog has loaded.
	 */
	import { untrack, type Snippet } from 'svelte';
	import {
		HEADING_FONTS,
		customFontCookie,
		customWeightCookie,
		headingFontCookie,
		type HeadingFont,
	} from './site-settings.js';
	import {
		customHeadingVars,
		googleFontHref,
		nearestGoogleFontWeight,
		type GoogleFont,
	} from './google-fonts.js';
	import { setHeadingFontContext } from './heading-font.svelte.js';
	import GoogleFontPicker from './google-font-picker.svelte';

	let {
		defaultFont,
		defaultCustom = null,
		defaultWeight = null,
		children,
	}: {
		defaultFont: HeadingFont;
		defaultCustom?: GoogleFont | null;
		defaultWeight?: number | null;
		children: Snippet;
	} = $props();

	let font = $state(untrack(() => defaultFont));
	let custom = $state<GoogleFont | null>(untrack(() => defaultCustom));
	let weight = $state<number | null>(untrack(() => defaultWeight));
	let picking = $state(false);

	/** Puts a custom family's name and weight on <html>, replacing the last. */
	function applyCustomVars(family: GoogleFont, w: number | null) {
		const root = document.documentElement.style;
		root.removeProperty('--font-custom-weight');
		for (const [name, value] of Object.entries(customHeadingVars(family, w)))
			root.setProperty(name, value);
	}

	function apply(next: HeadingFont) {
		font = next;
		document.documentElement.dataset.font = next;
		document.cookie = headingFontCookie(next);
	}

	function setFont(next: HeadingFont) {
		if (next === 'custom' && !custom) picking = true;
		else apply(next);
	}

	// A new family keeps the picked weight when it has it, else the nearest
	// weight it does have.
	function pick(family: GoogleFont) {
		const nextWeight = weight === null ? null : nearestGoogleFontWeight(family, weight);
		custom = family;
		weight = nextWeight;
		applyCustomVars(family, nextWeight);
		document.cookie = customFontCookie(family.n);
		document.cookie = customWeightCookie(nextWeight);
		apply('custom');
	}

	function setWeight(next: number | null) {
		weight = next;
		if (custom) applyCustomVars(custom, next);
		document.cookie = customWeightCookie(next);
	}

	setHeadingFontContext({
		get font() {
			return font;
		},
		get custom() {
			return custom;
		},
		get fonts() {
			return custom ? HEADING_FONTS : HEADING_FONTS.filter((f) => f !== 'custom');
		},
		setFont,
		browse: () => (picking = true),
		get weight() {
			return weight;
		},
		setWeight,
		restore: (next, family, w) => {
			custom = family;
			weight = w;
			if (family) applyCustomVars(family, w);
			font = next;
			// app.html's head script may have painted "custom" for a family the catalog lacks.
			document.documentElement.dataset.font = next;
		},
	});
</script>

<svelte:head>
	{#if font === 'custom' && custom}
		<link rel="stylesheet" href={googleFontHref(custom)} />
	{/if}
</svelte:head>

{@render children()}
<GoogleFontPicker
	open={picking}
	onOpenChange={(next) => (picking = next)}
	current={custom?.n ?? null}
	onPick={pick}
/>
