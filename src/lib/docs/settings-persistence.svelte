<!-- Ported from mickadesign/fluid-functionalism lib/docs/settings-persistence.tsx @ 6c7bfa59 (SettingsPersistence) -->
<script lang="ts">
	/**
	 * Docs-site-only: writes each "Make them yours" setting to its cookie when it
	 * changes, whether from the panel or a keyboard shortcut (T, R, S, I, A; F has
	 * its own writer in heading-font-provider.svelte, and the custom accent its own
	 * in accent-provider.svelte). Mount once inside every settings provider.
	 * Svelte: the site is prerendered, so nothing reads the cookies on a server.
	 * app.html's head script and settings-restore.svelte read them in the browser.
	 */
	import { useShapeContext } from '#lib/shape-context/index.js';
	import { useSizeContext } from '#lib/size-context/index.js';
	import { useThemeContext } from '#lib/site/theme-context.svelte.js';
	import { useBase } from '#lib/base-context.svelte.js';
	import { useIconLibrary } from './icon-playground.svelte.js';
	import { useAccent } from './accent.svelte.js';
	import { settingCookie, type SiteSettings } from './site-settings.js';

	let { initial }: { initial: SiteSettings } = $props();

	const theme = useThemeContext();
	const shape = useShapeContext();
	const size = useSizeContext();
	const icons = useIconLibrary();
	const base = useBase();
	const accent = useAccent();

	// The values the page started with: no write until one of them changes, so
	// a first visit sets no cookies at all.
	// svelte-ignore state_referenced_locally
	let written: SiteSettings = initial;

	$effect(() => {
		const current: SiteSettings = {
			theme: theme.theme,
			shape: shape.shape,
			size: size.size,
			icons: icons.iconLibrary,
			base: base.base,
			accent: accent.preset,
		};
		const before = written;
		for (const key of Object.keys(current) as (keyof SiteSettings)[]) {
			if (current[key] === before[key]) continue;
			document.cookie = settingCookie(key, current[key] as never);
		}
		written = current;
	});
</script>
