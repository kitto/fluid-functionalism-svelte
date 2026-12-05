<!-- Svelte-only: the cookie read upstream's app/layout.tsx does on the server. -->
<script lang="ts">
	// The site is prerendered, so every page is served with the default settings. Once it is
	// up, this hands each provider the visitor's saved values. app.html's head script has
	// already put the theme, size, heading font and accent on <html> before the first paint;
	// the radius, icon set and hover, which live in components' classes and markup, follow here.
	import { onMount } from 'svelte';
	import { useShapeContext } from '#lib/shape-context/index.js';
	import { useSizeContext } from '#lib/size-context/index.js';
	import { useThemeContext } from '#lib/site/theme-context.svelte.js';
	import { useBase } from '#lib/base-context.svelte.js';
	import { useIconLibrary } from './icon-playground.svelte.js';
	import { useAccent } from './accent.svelte.js';
	import { useHeadingFont } from './heading-font.svelte.js';
	import { googleFontWeights, type GoogleFont } from './google-fonts.js';
	import { useHoverModeSetting } from './hover-mode.svelte.js';
	import {
		DEFAULT_HEADING_FONT,
		readCookie,
		readCustomAccent,
		readHeadingFont,
		readHoverMode,
		readSettings,
	} from './site-settings.js';

	const theme = useThemeContext();
	const shape = useShapeContext();
	const size = useSizeContext();
	const icons = useIconLibrary();
	const base = useBase();
	const accent = useAccent();
	const font = useHeadingFont();
	const hover = useHoverModeSetting();

	// The heading font, and the Google Fonts family behind "custom": unknown
	// families fall back to Inter, and a weight the family lacks to Auto (as
	// upstream's root layout does). The catalog loads only when a family was saved.
	// A built-in saved font applies at once; the catalog only decides the custom family. If the
	// visitor changes the font (panel or F) before it loads, their choice stands.
	function restoreCustomFont(saved: ReturnType<typeof readHeadingFont>) {
		if (saved.font !== 'custom' && saved.font !== font.font) font.setFont(saved.font);
		const before = { font: font.font, custom: font.custom, weight: font.weight };
		const untouched = () =>
			font.font === before.font && font.custom === before.custom && font.weight === before.weight;
		void import('./google-fonts.json').then(
			(m) => {
				if (!untouched()) return;
				const catalog = m.default as GoogleFont[];
				const custom = catalog.find((f) => f.n === saved.customFamily) ?? null;
				const next = saved.font === 'custom' && !custom ? DEFAULT_HEADING_FONT : saved.font;
				const weight =
					custom &&
					saved.customWeight !== null &&
					googleFontWeights(custom).includes(saved.customWeight)
						? saved.customWeight
						: null;
				font.restore(next, custom, weight);
			},
			() => {
				// Offline: a built-in font has already applied; the custom family can't.
			},
		);
	}

	onMount(() => {
		const saved = readSettings(readCookie);
		if (saved.theme !== theme.theme) theme.setTheme(saved.theme);
		if (saved.shape !== shape.shape) shape.setShape(saved.shape);
		if (saved.size !== size.size) size.setSize(saved.size);
		if (saved.icons !== icons.iconLibrary) icons.setIconLibrary(saved.icons);
		if (saved.base !== base.base) base.setBase(saved.base);
		const custom = readCustomAccent(readCookie);
		if (custom) accent.setColor(custom);
		else if (saved.accent !== accent.preset) accent.setPreset(saved.accent);
		const savedFont = readHeadingFont(readCookie);
		if (savedFont.customFamily) restoreCustomFont(savedFont);
		else if (savedFont.font !== DEFAULT_HEADING_FONT && savedFont.font !== 'custom')
			font.setFont(savedFont.font);
		const savedHover = readHoverMode(readCookie);
		if (savedHover !== hover.mode) hover.setMode(savedHover);
	});
</script>
