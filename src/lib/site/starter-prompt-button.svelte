<!-- Ported from mickadesign/fluid-functionalism app/components/starter-install.tsx @ 6c7bfa59 (StarterPromptButton) -->
<script lang="ts">
	/**
	 * Home page "Copy install prompt": a brief that has a coding agent start a
	 * new app from the starter, with every component and the visitor's "Make
	 * them yours" settings and heading font. The prompt follows the settings
	 * live (panel or T, R, S, I, A, F, H). On the home page and in the right panel.
	 * Svelte: no analytics (upstream tracks the copy with Vercel's); the brief is built on
	 * click, since the site's address is part of it.
	 */
	import type { ButtonSize } from '#lib/components/ui/button/index.js';
	import { useShapeContext } from '#lib/shape-context/index.js';
	import { useSizeContext } from '#lib/size-context/index.js';
	import CopyPromptButton from '#lib/docs/copy-prompt-button.svelte';
	import { useHoverMode } from '#lib/docs/hover-mode.svelte.js';
	import { buildStarterPrompt } from '#lib/docs/install-prompt.js';
	import { useIconLibrary } from '#lib/docs/icon-playground.svelte.js';
	import { useHeadingFont } from '#lib/docs/heading-font.svelte.js';
	import { useAccent } from '#lib/docs/accent.svelte.js';
	import { useBase } from '#lib/base-context.svelte.js';
	import type { StarterSettings } from '#lib/starter/settings.js';
	import { useThemeContext } from './theme-context.svelte.js';

	let { size, class: className }: { size?: ButtonSize; class?: string } = $props();

	const theme = useThemeContext();
	const shape = useShapeContext();
	const sizeCtx = useSizeContext();
	const icons = useIconLibrary();
	const base = useBase();
	const accent = useAccent();
	const headingFont = useHeadingFont();
	const hover = useHoverMode();

	/** The current "Make them yours" settings, as the starter spells them. */
	function settings(): StarterSettings {
		return {
			theme: theme.theme,
			shape: shape.shape,
			size: sizeCtx.size,
			icons: icons.iconLibrary,
			base: base.base,
			accent: accent.preset,
		};
	}
</script>

<CopyPromptButton
	label="Copy install prompt"
	prompt={() =>
		buildStarterPrompt(
			window.location.origin,
			settings(),
			{ font: headingFont.font, custom: headingFont.custom, weight: headingFont.weight },
			accent.custom,
			hover(),
		)}
	{size}
	class={className}
/>
