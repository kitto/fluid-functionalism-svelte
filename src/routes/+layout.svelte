<script lang="ts">
	// Ported from mickadesign/fluid-functionalism app/layout.tsx @ 033f95e7 (RootLayout's providers)
	// Svelte: the site is prerendered, so the providers start at the first-visit defaults and
	// SettingsRestore hands them the visitor's saved cookies once the page is up. app.html's
	// head script paints the theme, size, heading font and accent before that. There is no
	// request to read the platform from, so no CommandMenuPlatform: key caps start as ⌘ and
	// swap to Ctrl after hydration off a Mac. The release marks come from
	// the server load and feed the sidebar's dots, the tiles' New badges and the site menu.
	import '../app.css';
	import { MotionConfig } from '#lib/motion/index.js';
	import { ShapeProvider } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import ThemeProvider from '#lib/site/theme-provider.svelte';
	import BaseProvider from '#lib/base-provider.svelte';
	import IconPlaygroundProvider from '#lib/docs/icon-playground-provider.svelte';
	import AccentProvider from '#lib/docs/accent-provider.svelte';
	import AccentShortcut from '#lib/docs/accent-shortcut.svelte';
	import HeadingFontProvider from '#lib/docs/heading-font-provider.svelte';
	import HeadingFontShortcut from '#lib/docs/heading-font-shortcut.svelte';
	import ShapeShortcut from '#lib/docs/shape-shortcut.svelte';
	import SizeShortcut from '#lib/docs/size-shortcut.svelte';
	import HoverModeProvider from '#lib/docs/hover-mode-provider.svelte';
	import HoverModeShortcut from '#lib/docs/hover-mode-shortcut.svelte';
	import FiltersPreferenceProvider from '#lib/docs/filters-preference-provider.svelte';
	import SizeAttribute from '#lib/docs/size-attribute.svelte';
	import SettingsPersistence from '#lib/docs/settings-persistence.svelte';
	import SettingsRestore from '#lib/docs/settings-restore.svelte';
	import SettingsToast from '#lib/docs/settings-toast.svelte';
	import { DEFAULT_HEADING_FONT, DEFAULT_SETTINGS } from '#lib/docs/site-settings.js';
	import { setGitHubStars } from '#lib/site/github-stars.js';
	import { setReleaseMarks } from '#lib/changelog/marks.svelte.js';
	import SidebarLayout from '#lib/site/sidebar-layout.svelte';
	import { page } from '$app/state';
	import { SITE } from '#lib/docs/install-brief.js';

	let { children, data } = $props();

	const settings = DEFAULT_SETTINGS;
	setGitHubStars(() => data.stars);
	setReleaseMarks(() => data.marks);
</script>

<!-- Svelte: the same pages are also served on workers.dev and preview URLs, so each names its
     address on the site's own domain. Upstream's Next metadata sets one only on /changelog. -->
<svelte:head>
	<link rel="canonical" href={SITE + page.url.pathname} />
</svelte:head>

<!-- reducedMotion="user" makes every motion component honor the OS "reduce
     motion" setting: transform / scale / position / layout animations are
     dropped, opacity and color fades are kept. One switch for the whole
     system — see motion-guidelines.md. -->
<MotionConfig reducedMotion="user">
	<ShapeProvider defaultShape={settings.shape}>
		<ShapeShortcut />
		<SizeProvider defaultSize={settings.size}>
			<SizeShortcut />
			<SizeAttribute />
			<ThemeProvider defaultTheme={settings.theme}>
				<IconPlaygroundProvider defaultLibrary={settings.icons}>
					<BaseProvider defaultBase={settings.base}>
						<AccentProvider defaultPreset={settings.accent} defaultCustom={null}>
							<AccentShortcut />
							<HeadingFontProvider defaultFont={DEFAULT_HEADING_FONT}>
								<HeadingFontShortcut />
								<HoverModeProvider defaultMode="fluid">
									<HoverModeShortcut />
									<SettingsPersistence initial={settings} />
									<SettingsRestore />
									<!-- The tables' filter chips, shown or hidden as the reader left them. -->
									<FiltersPreferenceProvider defaultHidden={null}>
										<SidebarLayout>
											{@render children()}
										</SidebarLayout>
									</FiltersPreferenceProvider>
									<SettingsToast />
								</HoverModeProvider>
							</HeadingFontProvider>
						</AccentProvider>
					</BaseProvider>
				</IconPlaygroundProvider>
			</ThemeProvider>
		</SizeProvider>
	</ShapeProvider>
</MotionConfig>
