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
		const savedFont = readHeadingFont(readCookie).font;
		if (savedFont !== DEFAULT_HEADING_FONT && savedFont !== font.font) font.setFont(savedFont);
		const savedHover = readHoverMode(readCookie);
		if (savedHover !== hover.mode) hover.setMode(savedHover);
	});
</script>
