// Ported from mickadesign/fluid-functionalism lib/starter/install.ts @ d26eb157
// ---------------------------------------------------------------------------
// The starter: one registry item that turns a fresh SvelteKit app (sv create, then
// shadcn-svelte init) into a Fluid Functionalism app with every component installed and the
// visitor's "Make them yours" settings applied. Pure functions only (they run in the
// /r/starter and /r/setup route handlers): settings in, registry item out.
//
// Two shapes of the same install:
//   - starter (for a new app): app.html (the accent and the font on <html>), the root
//     layout (Inter with its opsz axis), providers, a home page in the app shell, and the
//     radius scale the components are drawn for.
//   - setup (for an existing app): the components and one FluidRoot wrapper; the app wires
//     it in itself.
// ---------------------------------------------------------------------------
// Svelte: shadcn-svelte has no `create` and no `registry:item`, so both are `registry:block`s; the
// starter is added to an app that `sv create` and `shadcn-svelte init` made (upstream's is a `registry:base` that
// `shadcn create` starts a Next.js app from, with a components.json config). The site has no
// fixed domain, so dependencies are URLs relative to the item, like every payload in r/, and
// the site's address comes from the request. Theme switching is mode-watcher (upstream:
// next-themes). The app shell is the sidebar-app block's own files (upstream generates the
// same files from the sidebar playground's default preset, which this port has no playground
// for yet); the route reads them from the served block.

import { starterSlug, type StarterSettings } from './settings.js';
import { ACCENT_PRESETS, accentCss } from '#lib/accent.js';

/** Registry items the starter leaves out: `sidebar-app` writes its own page
 *  route (/sidebar), and the starter writes the same shell files under the
 *  same names for its home page instead. */
const EXCLUDED = new Set(['sidebar-app']);

const ICON_SETS: Record<
	Exclude<StarterSettings['icons'], 'lucide'>,
	{ item: string; exportName: string }
> = {
	tabler: { item: 'icons-tabler', exportName: 'tablerIcons' },
	phosphor: { item: 'icons-phosphor', exportName: 'phosphorIcons' },
	hugeicons: { item: 'icons-hugeicons', exportName: 'hugeiconsIcons' },
	fluid: { item: 'icons-fluid', exportName: 'fluidIcons' },
};

/** A file the starter writes. Svelte: shadcn-svelte places a `registry:page` under
 *  src/routes, a `registry:component` under the components alias, and a `registry:file`
 *  whose target starts with `~/` at that path in the app, replacing what is there. */
export interface StarterFile {
	type: 'registry:file' | 'registry:page' | 'registry:component';
	target: string;
	content: string;
}

interface ManifestItem {
	name: string;
	type: string;
}

/** Where the payload is served, which decides its relative dependency URLs. */
export type StarterHover = 'fluid' | 'standard';

/** Every installable item, once, by the name it is served under. The Base UI
 *  builds (`*-base`) are served under their plain name, and of the icon sets
 *  only the chosen one installs (each pulls its own icon package). */
export function starterRegistryDeps(items: readonly ManifestItem[], s: StarterSettings): string[] {
	const chosenSet = s.icons === 'lucide' ? null : ICON_SETS[s.icons].item;
	return items
		.map((i) => i.name)
		.filter(
			(name) =>
				// Standard hover's item is served as standard/use-fluid-hover; a
				// standard starter reaches it through its dependency URLs.
				!name.endsWith('-standard') &&
				!EXCLUDED.has(name) &&
				(!name.startsWith('icons-') || name === chosenSet),
		)
		.map((name) => name.replace(/-base$/, ''));
}

export const SETTING_LABELS = {
	theme: { system: 'System', light: 'Light', dark: 'Dark' },
	shape: { sharp: 'Sharp', rounded: 'Rounded', pill: 'Pill' },
	size: { default: 'Default', compact: 'Compact' },
	icons: {
		lucide: 'Lucide',
		tabler: 'Tabler',
		phosphor: 'Phosphor',
		hugeicons: 'HugeIcons',
		fluid: 'Fluid Functionalism',
	},
	base: { radix: 'Radix', base: 'Base UI' },
	accent: Object.fromEntries(Object.entries(ACCENT_PRESETS).map(([k, v]) => [k, v.label])) as {
		[K in keyof typeof ACCENT_PRESETS]: string;
	},
} as const;

/** "Base UI, rounded, default size, Lucide icons, system theme, blue
 *  accent". A custom accent (site-only, a hex) replaces the preset's name. */
export function describeSettings(s: StarterSettings, customAccent: string | null = null): string {
	return [
		SETTING_LABELS.base[s.base],
		SETTING_LABELS.shape[s.shape].toLowerCase(),
		`${SETTING_LABELS.size[s.size].toLowerCase()} size`,
		`${SETTING_LABELS.icons[s.icons]} icons`,
		`${SETTING_LABELS.theme[s.theme].toLowerCase()} theme`,
		`${customAccent ?? SETTING_LABELS.accent[s.accent].toLowerCase()} accent`,
	].join(', ');
}

/** Header for the files that carry settings: where they came from, in words. */
function settingsComment(s: StarterSettings, kind: 'starter' | 'setup', site: string): string {
	return `// Generated by ${site}/r/${kind}/${starterSlug(s)}.json\n\t// Settings: ${describeSettings(s)}.`;
}

// ── Files ──────────────────────────────────────────────────────────────────

/** Svelte: SvelteKit's <html> lives in app.html, not the root layout, so the accent and the
 *  font classes go here (upstream sets both on <html> in app/layout.tsx). */
function appHtmlFile(s: StarterSettings): string {
	const lightDark = accentCss(s.accent, null).startsWith('light-dark');
	return `<!doctype html>
<!--
	The accent (${ACCENT_PRESETS[s.accent].label}): focus rings, the switch track and every other
	accented detail read --fluid-accent. Change it here.${
		lightDark
			? `
	light-dark() picks the light or dark shade from the theme's color-scheme.`
			: ''
	}
-->
<html lang="en" class="font-sans antialiased" style="--fluid-accent: ${accentCss(s.accent, null)}">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="text-scale" content="scale" />
		%sveltekit.head%
	</head>
	<body data-sveltekit-preload-data="hover">
		<div style="display: contents">%sveltekit.body%</div>
	</body>
</html>
`;
}

/** Svelte: as `sv create` writes it (the stylesheet beside it, the favicon from
 *  $lib/assets), plus the fonts and the providers. */
function layoutFile(): string {
	return `<script lang="ts">
	import './layout.css';
	// Inter with its optical-size axis: Fluid Functionalism animates a label's
	// weight together with opsz, so it gets bolder without getting wider. Without
	// the axis (or with a static Inter) weight changes shift the layout.
	import '@fontsource-variable/inter/opsz.css';
	import '@fontsource-variable/geist-mono';
	import favicon from '$LIB$/assets/favicon.svg';
	import Providers from '$COMPONENTS$/providers.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>My app</title>
	<meta name="description" content="Built with Fluid Functionalism." />
</svelte:head>

<Providers>{@render children()}</Providers>
`;
}

function providersFile(s: StarterSettings, site: string): string {
	const set = s.icons === 'lucide' ? null : ICON_SETS[s.icons];
	const lines = [
		`<script lang="ts">`,
		`\t${settingsComment(s, 'starter', site)}`,
		`\t// Change a value below and every component follows.`,
		``,
		`\timport type { Snippet } from 'svelte';`,
		`\timport ThemeProvider from '$COMPONENTS$/theme-provider.svelte';`,
		`\timport { FluidProvider } from '$LIB$/fluid-provider/index.js';`,
	];
	if (set) lines.push(`\timport { ${set.exportName} } from '$LIB$/${set.item}/index.js';`);
	lines.push(
		``,
		`\tlet { children }: { children: Snippet } = $props();`,
		`</script>`,
		``,
		`<ThemeProvider defaultMode="${s.theme}">`,
		`\t<FluidProvider shape="${s.shape}" size="${s.size}"${set ? ` icons={${set.exportName}}` : ''}>`,
		`\t\t{@render children()}`,
		`\t</FluidProvider>`,
		`</ThemeProvider>`,
		``,
	);
	return lines.join('\n');
}

function themeProviderFile(): string {
	return `<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ModeWatcher, mode, setMode } from 'mode-watcher';

	// mode-watcher on the class strategy the theme tokens read (.dark on <html>),
	// plus a D shortcut that flips between light and dark.
	let {
		children,
		defaultMode = 'system',
	}: { children: Snippet; defaultMode?: 'system' | 'light' | 'dark' } = $props();

	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || event.repeat) return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (event.key.toLowerCase() !== 'd') return;
		const target = event.target;
		if (
			target instanceof HTMLElement &&
			(target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
		) {
			return;
		}
		setMode(mode.current === 'dark' ? 'light' : 'dark');
	}
</script>

<svelte:window {onkeydown} />

<ModeWatcher {defaultMode} disableTransitions />
{@render children()}
`;
}

function pageFile(): string {
	return `<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { setMode, userPrefersMode } from 'mode-watcher';
	import { SidebarProvider, SidebarInset } from '$COMPONENTS$/ui/sidebar/index.js';
	import { Select, SelectTrigger, SelectContent, SelectItem } from '$COMPONENTS$/ui/select/index.js';
	import { CheckboxGroup, CheckboxItem } from '$COMPONENTS$/ui/checkbox-group/index.js';
	import { Button } from '$COMPONENTS$/ui/button/index.js';
	import { AppSidebar } from '$COMPONENTS$/sidebar-app/index.js';
	import { SidebarInsetTopbar } from '$COMPONENTS$/sidebar-inset-topbar/index.js';
	import { useShapeContext, type ShapeVariant } from '$LIB$/shape-context/index.js';
	import { useSizeContext, typeClass, type SizeVariant } from '$LIB$/size-context/index.js';
	import { SurfaceProvider } from '$LIB$/surface-context/index.js';
	import { fontWeights } from '$LIB$/font-weight.js';
	import { useIcons } from '$LIB$/icon-context/index.js';
	import { cn } from '$UTILS$.js';

	const THEMES = [
		{ value: 'system', label: 'System' },
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' },
	] as const;
	const SHAPES: { value: ShapeVariant; label: string }[] = [
		{ value: 'sharp', label: 'Sharp' },
		{ value: 'rounded', label: 'Rounded' },
		{ value: 'pill', label: 'Pill' },
	];
	const SIZES: { value: SizeVariant; label: string }[] = [
		{ value: 'default', label: 'Default' },
		{ value: 'compact', label: 'Compact' },
	];
	const TOPICS = ['Mentions', 'Replies', 'Weekly digest', 'Product news'];

	const shape = useShapeContext();
	const size = useSizeContext();
	const icons = useIcons();
	const topics = new SvelteSet([0, 1]);

	// The theme is only known in the browser (mode-watcher reads it after
	// hydration), so the server renders the control with "system".
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});

	const toggleTopic = (i: number) => {
		if (topics.has(i)) topics.delete(i);
		else topics.add(i);
	};
</script>

{#snippet settingRow(label: string, hint: string | undefined, control: Snippet)}
	<div class="flex items-center justify-between gap-4 pl-2">
		<div class="flex flex-col">
			<span class={cn(typeClass('body', size.size), 'text-foreground')}>{label}</span>
			{#if hint}
				<span class={cn(typeClass('caption', size.size), 'text-muted-foreground')}>{hint}</span>
			{/if}
		</div>
		{@render control()}
	</div>
{/snippet}

{#snippet themeSelect()}
	<Select
		value={mounted ? userPrefersMode.current : 'system'}
		onValueChange={(v) => setMode(v as 'system' | 'light' | 'dark')}
	>
		<SelectTrigger variant="borderless" class="w-auto min-w-0" />
		<SelectContent>
			{#each THEMES as o, i (o.value)}
				<SelectItem value={o.value} index={i}>{o.label}</SelectItem>
			{/each}
		</SelectContent>
	</Select>
{/snippet}

{#snippet shapeSelect()}
	<Select value={shape.shape} onValueChange={(v) => shape.setShape(v as ShapeVariant)}>
		<SelectTrigger variant="borderless" class="w-auto min-w-0" />
		<SelectContent>
			{#each SHAPES as o, i (o.value)}
				<SelectItem value={o.value} index={i}>{o.label}</SelectItem>
			{/each}
		</SelectContent>
	</Select>
{/snippet}

{#snippet sizeSelect()}
	<Select value={size.size} onValueChange={(v) => size.setSize(v as SizeVariant)}>
		<SelectTrigger variant="borderless" class="w-auto min-w-0" />
		<SelectContent>
			{#each SIZES as o, i (o.value)}
				<SelectItem value={o.value} index={i}>{o.label}</SelectItem>
			{/each}
		</SelectContent>
	</Select>
{/snippet}

<SidebarProvider>
	<AppSidebar />
	<SidebarInset>
		<SidebarInsetTopbar />
		<main class="flex flex-1 justify-center p-6">
			<div class="flex w-full max-w-xl flex-col gap-10 py-10">
				<header class="flex flex-col gap-2">
					<h1
						class={cn(typeClass('display', size.size), 'text-foreground')}
						style:font-variation-settings={fontWeights.semibold}
					>
						Your app starts here
					</h1>
					<p class={cn(typeClass('body', size.size), 'text-muted-foreground')}>
						Every Fluid Functionalism component is in src/lib/components/ui, set to the choices
						you made on the site. Edit src/routes/+page.svelte to start building, and
						src/lib/components/providers.svelte to change the defaults.
					</p>
				</header>

				<section class="flex flex-col gap-3">
					<h2
						class={cn(typeClass('subtitle', size.size), 'text-foreground')}
						style:font-variation-settings={fontWeights.semibold}
					>
						Make it yours
					</h2>
					<!-- bg-muted is surface 2: popups opened in here lift above it -->
					<SurfaceProvider value={2}>
						<div class="flex flex-col gap-1 rounded-xl bg-muted p-3">
							{@render settingRow('Theme', 'Press D to flip light and dark', themeSelect)}
							{@render settingRow('Radius', undefined, shapeSelect)}
							{@render settingRow('Size', undefined, sizeSelect)}
						</div>
					</SurfaceProvider>
				</section>

				<section class="flex flex-col gap-3">
					<h2
						class={cn(typeClass('subtitle', size.size), 'text-foreground')}
						style:font-variation-settings={fontWeights.semibold}
					>
						Notify me about
					</h2>
					<!-- One hover highlight glides between rows; checked neighbours merge -->
					<CheckboxGroup checkedIndices={topics}>
						{#each TOPICS as label, i (label)}
							<CheckboxItem
								index={i}
								{label}
								checked={topics.has(i)}
								onToggle={() => toggleTopic(i)}
							/>
						{/each}
					</CheckboxGroup>
				</section>

				<div class="flex flex-wrap gap-2">
					<Button variant="primary" leadingIcon={icons.check}>Save</Button>
					<Button variant="tertiary" onclick={() => topics.clear()}>Clear</Button>
				</div>
			</div>
		</main>
	</SidebarInset>
</SidebarProvider>
`;
}

function fluidRootFile(s: StarterSettings, site: string): string {
	const set = s.icons === 'lucide' ? null : ICON_SETS[s.icons];
	const lines = [
		`<script lang="ts">`,
		`\t${settingsComment(s, 'setup', site)}`,
		`\t// Wrap the root layout's children in <FluidRoot>, inside your theme provider.`,
		``,
		`\timport type { Snippet } from 'svelte';`,
		`\timport { FluidProvider } from '$LIB$/fluid-provider/index.js';`,
	];
	if (set) lines.push(`\timport { ${set.exportName} } from '$LIB$/${set.item}/index.js';`);
	lines.push(
		``,
		`\tlet { children }: { children: Snippet } = $props();`,
		`</script>`,
		``,
		`<FluidProvider shape="${s.shape}" size="${s.size}"${set ? ` icons={${set.exportName}}` : ''}>`,
		`\t{@render children()}`,
		`</FluidProvider>`,
		``,
	);
	return lines.join('\n');
}

/** The app shell: the sidebar-app block's components, at the paths the block
 *  puts them, without its /sidebar page. */
export function shellFiles(sidebarApp: { files?: StarterFile[] } | null): StarterFile[] {
	return (sidebarApp?.files ?? [])
		.filter((f) => f.type !== 'registry:page')
		.map(({ type, target, content }) => ({ type, target, content }));
}

export function starterFiles(
	s: StarterSettings,
	shell: readonly StarterFile[],
	site: string,
): StarterFile[] {
	return [
		{ type: 'registry:file', target: '~/src/app.html', content: appHtmlFile(s) },
		{ type: 'registry:page', target: '+layout.svelte', content: layoutFile() },
		{ type: 'registry:page', target: '+page.svelte', content: pageFile() },
		{ type: 'registry:component', target: 'providers.svelte', content: providersFile(s, site) },
		{ type: 'registry:component', target: 'theme-provider.svelte', content: themeProviderFile() },
		...shell,
	];
}

export function setupFiles(s: StarterSettings, site: string): StarterFile[] {
	return [
		{ type: 'registry:component', target: 'fluid-root.svelte', content: fluidRootFile(s, site) },
	];
}

// ── Items ──────────────────────────────────────────────────────────────────

/** shadcn's new-project CSS derives the radius scale from --radius (8, 10
 *  and 14px for md, lg, xl); the components are drawn on Tailwind's own
 *  scale (6, 8, 12px), where their nested radii stay concentric. */
const RADIUS_SCALE = {
	'radius-sm': '0.25rem',
	'radius-md': '0.375rem',
	'radius-lg': '0.5rem',
	'radius-xl': '0.75rem',
	'radius-2xl': '1rem',
	'radius-3xl': '1.5rem',
	'radius-4xl': '2rem',
};

/** Svelte: the fonts the root layout loads, as Tailwind's font-sans and font-mono (upstream's
 *  next/font sets the same two variables). */
const FONT_THEME = {
	'font-sans': "'Inter Variable', ui-sans-serif, system-ui, sans-serif",
	'font-mono': "'Geist Mono Variable', ui-monospace, monospace",
};

/** An item's URL from a payload at r/<kind>/<slug>.json (fluid) or
 *  r/standard/<kind>/<slug>.json (standard), relative like every URL in r/: a
 *  standard payload reaches the items with a standard twin (`closure`) in
 *  r/standard/ and the rest in r/. */
function depUrl(name: string, hover: StarterHover, closure: ReadonlySet<string>): string {
	if (hover === 'standard' && !closure.has(name)) return `../../${name}.json`;
	return `../${name}.json`;
}

export interface StarterBuild {
	/** Where the site is served: the files' header comment and the docs line name it. */
	site: string;
	hover?: StarterHover;
	/** Items with a standard-hover twin (fluidHoverClosure); only read when hover is standard. */
	closure?: ReadonlySet<string>;
}

function registryDepsFor(
	s: StarterSettings,
	items: readonly ManifestItem[],
	{ hover = 'fluid', closure = new Set() }: StarterBuild,
): string[] {
	return starterRegistryDeps(items, s).map((dep) => depUrl(dep, hover, closure));
}

export function buildStarterItem(
	s: StarterSettings,
	items: readonly ManifestItem[],
	shell: readonly StarterFile[],
	build: StarterBuild,
) {
	const slug = starterSlug(s);
	return {
		$schema: 'https://shadcn-svelte.com/schema/registry-item.json',
		name: `starter-${slug}`,
		type: 'registry:block',
		title: 'Fluid Functionalism starter',
		description: `A SvelteKit app with every Fluid Functionalism component installed and these settings applied: ${describeSettings(s)}.`,
		docs: `Every component is in src/lib/components/ui. Edit src/routes/+page.svelte to start, src/lib/components/providers.svelte to change the defaults. Docs: ${build.site}/docs`,
		dependencies: [
			'mode-watcher',
			'motion',
			'@fontsource-variable/inter',
			'@fontsource-variable/geist-mono',
		],
		registryDependencies: registryDepsFor(s, items, build),
		cssVars: { theme: { ...FONT_THEME, ...RADIUS_SCALE } },
		files: starterFiles(s, shell, build.site),
	};
}

export function buildSetupItem(
	s: StarterSettings,
	items: readonly ManifestItem[],
	build: StarterBuild,
) {
	const slug = starterSlug(s);
	return {
		$schema: 'https://shadcn-svelte.com/schema/registry-item.json',
		name: `setup-${slug}`,
		type: 'registry:block',
		title: 'Fluid Functionalism setup',
		description: `Every Fluid Functionalism component, plus a FluidRoot wrapper with these settings: ${describeSettings(s)}.`,
		docs: `Wrap the root layout's children in <FluidRoot> from src/lib/components/fluid-root.svelte, and load Inter with its opsz axis (@fontsource-variable/inter/opsz.css). Docs: ${build.site}/docs`,
		dependencies: ['motion'],
		registryDependencies: registryDepsFor(s, items, build),
		files: setupFiles(s, build.site),
	};
}
