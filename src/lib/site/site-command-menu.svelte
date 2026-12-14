<!-- Ported from mickadesign/fluid-functionalism app/components/site-command-menu.tsx @ d26eb157 (SiteCommandMenu) -->
<script lang="ts">
	// Svelte: the rows' data and what this port leaves out are in site-command-menu-items.ts.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { showSuccessToast } from '#lib/docs/settings-toast.js';
	import {
		CommandMenu,
		CommandMenuDialog,
		CommandMenuInput,
		CommandMenuTabs,
		CommandMenuList,
		CommandMenuEmpty,
		CommandMenuFooter,
	} from '#lib/components/ui/command-menu/index.js';
	import { componentList } from '#lib/docs/components.js';
	import { navComponents, navSystems } from '#lib/docs/nav.js';
	import { installCommand } from '#lib/docs/install-prompt.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useShapeContext } from '#lib/shape-context/index.js';
	import { useSizeContext } from '#lib/size-context/index.js';
	import {
		iconLibraryLabels,
		iconLibraryOrder,
		useIconLibrary,
		type IconLibrary,
	} from '#lib/docs/icon-playground.svelte.js';
	import { useBase } from '#lib/base-context.svelte.js';
	import { useAccent } from '#lib/docs/accent.svelte.js';
	import { HOVER_MODE_LABELS, useHoverModeSetting } from '#lib/docs/hover-mode.svelte.js';
	import { HOVER_MODES } from '#lib/docs/site-settings.js';
	import { ACCENT_ORDER, ACCENT_PRESETS } from '#lib/accent.js';
	import { useThemeContext } from './theme-context.svelte.js';
	import { useSiteCommandMenu } from './site-command-menu.js';
	import { useReleaseMarks } from '#lib/changelog/marks.svelte.js';
	import {
		ACCENT_SWATCHES,
		BASES,
		GITHUB_URL,
		PAGES,
		PAGE_ORDER,
		RECENT_MAX,
		SHAPES,
		SIZES,
		TABS,
		THEMES,
		readRecent,
		writeRecent,
		type SiteItem,
	} from './site-command-menu-items.js';

	const menu = useSiteCommandMenu();
	const icons = useIcons();
	const themeCtx = useThemeContext();
	const shapeCtx = useShapeContext();
	const sizeCtx = useSizeContext();
	const iconCtx = useIconLibrary();
	const baseCtx = useBase();
	const accent = useAccent();
	const hoverSetting = useHoverModeSetting();
	let tab = $state('all');
	let recent = $state<string[]>([]);

	// Recent pages seed the suggestions; read after mount so the server and
	// the first client render agree.
	$effect(() => {
		if (menu.open) recent = readRecent();
	});

	const remember = (href: string) => {
		const next = [href, ...readRecent().filter((v) => v !== href)].slice(0, RECENT_MAX);
		writeRecent(next);
		recent = next;
	};

	const go = (href: string) => {
		remember(href);
		void goto(href);
	};

	// New and Updated follow the latest changelog release, like the sidebar.
	const marks = useReleaseMarks();

	const pathname = $derived(page.url.pathname.replace(/(.)\/$/, '$1'));
	const currentComponent = $derived(componentList.find((c) => `/docs/${c.slug}` === pathname));
	const pageIndex = $derived(PAGE_ORDER.indexOf(pathname));

	const items = $derived.by<SiteItem[]>(() => {
		const mark = (slug: string) =>
			marks.isNew(slug) ? 'New' : marks.isUpdated(slug) ? 'Updated' : undefined;
		const current = (on: boolean) => (on ? 'Current' : undefined);
		const pages: SiteItem[] = [
			...PAGES.map((p) => ({
				kind: 'page' as const,
				value: p.href,
				label: p.label,
				action: `Open ${p.label}`,
				icon: icons[p.icon],
				keywords: p.keywords,
				group: 'Pages',
				onSelect: () => go(p.href),
			})),
			...navSystems.map((s) => ({
				kind: 'page' as const,
				value: `/docs/${s.slug}`,
				label: s.name,
				action: `Open ${s.name}`,
				description: mark(s.slug),
				keywords: [s.slug, ...s.description.split(/\W+/)],
				group: 'System',
				onSelect: () => go(`/docs/${s.slug}`),
			})),
			...navComponents.map((c) => ({
				kind: 'page' as const,
				value: `/docs/${c.slug}`,
				label: c.name,
				action: `Open ${c.name}`,
				description: mark(c.slug),
				keywords: [c.slug, ...c.description.split(/\W+/)],
				group: 'Components',
				onSelect: () => go(`/docs/${c.slug}`),
			})),
		];
		const settings: SiteItem[] = [
			...THEMES.map((t) => ({
				kind: 'setting' as const,
				value: `theme:${t.value}`,
				label: `Theme: ${t.label}`,
				action: `Set theme to ${t.label}`,
				description: current(themeCtx.theme === t.value),
				icon: icons[t.icon],
				keywords: ['theme', 'appearance', 'mode', t.value],
				group: 'Settings',
				onSelect: () => {
					themeCtx.setTheme(t.value);
					showSuccessToast(`Theme set to ${t.label}`);
				},
			})),
			...ACCENT_ORDER.map((a) => ({
				kind: 'setting' as const,
				value: `accent:${a}`,
				label: `Accent: ${ACCENT_PRESETS[a].label}`,
				action: `Set accent to ${ACCENT_PRESETS[a].label}`,
				description: current(!accent.custom && accent.preset === a),
				icon: ACCENT_SWATCHES[a],
				keywords: ['accent', 'color', 'brand', 'focus', a],
				group: 'Settings',
				onSelect: () => {
					accent.setPreset(a);
					showSuccessToast(`Accent set to ${ACCENT_PRESETS[a].label}`);
				},
			})),
			...SHAPES.map((s) => ({
				kind: 'setting' as const,
				value: `shape:${s.value}`,
				label: `Radius: ${s.label}`,
				action: `Set radius to ${s.label}`,
				description: current(shapeCtx.shape === s.value),
				icon: icons[s.icon],
				keywords: ['radius', 'shape', 'corners', s.value],
				group: 'Settings',
				onSelect: () => {
					shapeCtx.setShape(s.value);
					showSuccessToast(`Radius set to ${s.label}`);
				},
			})),
			...SIZES.map((s) => ({
				kind: 'setting' as const,
				value: `size:${s.value}`,
				label: `Size: ${s.label}`,
				action: `Set size to ${s.label}`,
				description: current(sizeCtx.size === s.value),
				icon: icons.scaling,
				keywords: ['size', 'density', 'ladder', s.value],
				group: 'Settings',
				onSelect: () => {
					sizeCtx.setSize(s.value);
					showSuccessToast(`Size set to ${s.label}`);
				},
			})),
			...iconLibraryOrder.map((lib: IconLibrary) => ({
				kind: 'setting' as const,
				value: `icons:${lib}`,
				label: `Icons: ${iconLibraryLabels[lib]}`,
				action: `Set icons to ${iconLibraryLabels[lib]}`,
				description: current(iconCtx.iconLibrary === lib),
				icon: icons.palette,
				keywords: ['icons', 'library', lib],
				group: 'Settings',
				onSelect: () => {
					iconCtx.setIconLibrary(lib);
					showSuccessToast(`Icons set to ${iconLibraryLabels[lib]}`);
				},
			})),
			...BASES.map((b) => ({
				kind: 'setting' as const,
				value: `primitive:${b.value}`,
				label: `Primitive: ${b.label}`,
				action: `Set primitive to ${b.label}`,
				description: current(baseCtx.base === b.value),
				icon: icons.settings,
				keywords: ['primitive', 'flavor', 'radix', 'base ui', b.value],
				group: 'Settings',
				onSelect: () => {
					baseCtx.setBase(b.value);
					showSuccessToast(`Primitive set to ${b.label}`);
				},
			})),
			...HOVER_MODES.map((m) => ({
				kind: 'setting' as const,
				value: `hover:${m}`,
				label: `Hover: ${HOVER_MODE_LABELS[m]}`,
				action: `Set hover to ${HOVER_MODE_LABELS[m]}`,
				description: current(hoverSetting.mode === m),
				icon: icons.settings,
				keywords: ['hover', 'fluid', 'standard', 'highlight', m],
				group: 'Settings',
				onSelect: () => {
					hoverSetting.setMode(m);
					showSuccessToast(`Hover set to ${HOVER_MODE_LABELS[m]}`);
				},
			})),
		];
		const component = currentComponent;
		const actions: SiteItem[] = [
			...(component
				? [
						{
							kind: 'action' as const,
							value: 'action:copy-install',
							label: 'Copy install command',
							description: component.name,
							icon: icons.copy,
							keywords: ['npx', 'shadcn', 'add', 'registry'],
							group: 'Actions',
							onSelect: () => {
								// Svelte: the shadcn-svelte command for this site's registry.
								const cmd = installCommand(location.origin, component.slug, hoverSetting.mode);
								// The toast follows the write: no clipboard (an insecure
								// context) or a refused write must not announce a copy.
								navigator.clipboard
									?.writeText(cmd)
									.then(() => showSuccessToast('Install command copied'))
									.catch(() => {});
							},
						},
					]
				: []),
			...(pageIndex > 0
				? [
						{
							kind: 'action' as const,
							value: 'action:previous',
							label: 'Previous page',
							action: 'Go to the previous page',
							icon: icons['arrow-left'],
							shortcut: 'left',
							group: 'Actions',
							onSelect: () => go(PAGE_ORDER[pageIndex - 1]),
						},
					]
				: []),
			...(pageIndex >= 0 && pageIndex < PAGE_ORDER.length - 1
				? [
						{
							kind: 'action' as const,
							value: 'action:next',
							label: 'Next page',
							action: 'Go to the next page',
							icon: icons['arrow-right'],
							shortcut: 'right',
							group: 'Actions',
							onSelect: () => go(PAGE_ORDER[pageIndex + 1]),
						},
					]
				: []),
			{
				kind: 'action' as const,
				value: 'action:github',
				label: 'Open on GitHub',
				description: 'kitto/fluid-functionalism-svelte',
				icon: icons.link,
				keywords: ['source', 'star', 'repository'],
				group: 'Actions',
				onSelect: () => window.open(GITHUB_URL, '_blank', 'noopener'),
			},
		];
		return [...pages, ...settings, ...actions];
	});

	const visible = $derived(tab === 'all' ? items : items.filter((item) => item.kind === tab));
</script>

<CommandMenuDialog
	open={menu.open}
	onOpenChange={menu.setOpen}
	title="Site menu"
	description="Jump to a page or change a setting."
>
	<CommandMenu items={visible} suggestions={recent} suggestionsLabel="Recent">
		<CommandMenuInput placeholder="Go to a page, change a setting…" />
		<CommandMenuTabs tabs={TABS} value={tab} onValueChange={(v) => (tab = v)} />
		<CommandMenuList>
			<CommandMenuEmpty>Nothing matches.</CommandMenuEmpty>
		</CommandMenuList>
		<CommandMenuFooter />
	</CommandMenu>
</CommandMenuDialog>
