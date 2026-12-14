<!-- Ported from mickadesign/fluid-functionalism lib/docs/google-font-picker.tsx @ d26eb157 -->
<script lang="ts" module>
	import type { GoogleFont } from './google-fonts.js';

	/** Rows per query: enough to scan, few enough to preview in one request. */
	const LIMIT = 50;

	/** How long typing pauses before the rows' preview faces load: one request
	 *  per settled query, not one per keystroke. */
	const PREVIEW_DELAY_MS = 200;

	/** The rows arrive filtered (see `results`); the menu shows them as is. */
	const KEEP_ALL = () => true;

	/** Google's categories, as tabs. Display faces go under Other, with the
	 *  families Google leaves uncategorized. */
	const TABS = [
		{ value: 'all', label: 'All' },
		{ value: 's', label: 'Serif' },
		{ value: 'a', label: 'Sans serif' },
		{ value: 'h', label: 'Handwriting' },
		{ value: 'm', label: 'Mono' },
		{ value: 'other', label: 'Other' },
	];

	function inTab(font: GoogleFont, tab: string): boolean {
		if (tab === 'all') return true;
		if (tab === 'other')
			return font.c !== 's' && font.c !== 'a' && font.c !== 'h' && font.c !== 'm';
		return font.c === tab;
	}
</script>

<script lang="ts">
	/**
	 * Docs-site-only: the whole Google Fonts catalog in a command menu, each
	 * row set in its own face. The catalog loads on first open. Before anything
	 * is typed it lists popular heading families; typing matches names, prefix
	 * matches first, LIMIT rows at most. The tabs narrow both to a category.
	 */
	import {
		CommandMenu,
		CommandMenuDialog,
		CommandMenuEmpty,
		CommandMenuFooter,
		CommandMenuInput,
		CommandMenuItem,
		CommandMenuList,
		CommandMenuTabs,
		type CommandMenuItemData,
	} from '#lib/components/ui/command-menu/index.js';
	import { POPULAR_GOOGLE_FONTS, googleFontPreviewHref } from './google-fonts.js';

	let {
		open,
		onOpenChange,
		current,
		onPick,
	}: {
		open: boolean;
		onOpenChange: (open: boolean) => void;
		/** The family picked last, listed first while the query is empty. */
		current: string | null;
		onPick: (font: GoogleFont) => void;
	} = $props();

	let catalog = $state.raw<GoogleFont[] | null>(null);
	// A failed load (offline, or a chunk swapped by a deploy) says so instead
	// of loading forever, and the next open tries again.
	let failed = $state(false);
	let query = $state('');
	let tab = $state('all');

	$effect(() => {
		if (!open || catalog || failed) return;
		let live = true;
		import('./google-fonts.json').then(
			(m) => {
				if (live) catalog = m.default as GoogleFont[];
			},
			() => {
				if (live) failed = true;
			},
		);
		return () => {
			live = false;
		};
	});

	const byName = $derived(new Map((catalog ?? []).map((f) => [f.n, f])));

	const results = $derived.by(() => {
		if (!catalog) return [];
		const q = query.trim().toLowerCase();
		if (!q) {
			const names = current
				? [current, ...POPULAR_GOOGLE_FONTS.filter((n) => n !== current)]
				: POPULAR_GOOGLE_FONTS;
			const popular = names
				.map((n) => byName.get(n))
				.filter((f): f is GoogleFont => !!f && inTab(f, tab));
			if (tab === 'all') return popular;
			// A category lists its popular families first, then the rest in
			// alphabetical order: most categories have few popular ones or none.
			const rest = catalog.filter((f) => inTab(f, tab) && !popular.includes(f));
			return [...popular, ...rest].slice(0, LIMIT);
		}
		const prefix: GoogleFont[] = [];
		const inner: GoogleFont[] = [];
		for (const f of catalog) {
			if (!inTab(f, tab)) continue;
			const name = f.n.toLowerCase();
			if (name.startsWith(q)) prefix.push(f);
			else if (name.includes(q)) inner.push(f);
		}
		return [...prefix, ...inner].slice(0, LIMIT);
	});

	// The previews follow the rows once typing settles; the previous sheet
	// stays until then, so rows already shown keep their faces.
	const resultsHref = $derived(results.length > 0 ? googleFontPreviewHref(results) : null);
	// The popular list on open needs no wait.
	const settled = $derived(query.trim() === '');
	let previewHref = $state<string | null>(null);
	$effect(() => {
		if (!resultsHref) return;
		const href = resultsHref;
		const id = setTimeout(() => (previewHref = href), settled ? 0 : PREVIEW_DELAY_MS);
		return () => clearTimeout(id);
	});

	const items = $derived<CommandMenuItemData[]>(results.map((f) => ({ value: f.n, label: f.n })));
</script>

<CommandMenuDialog
	{open}
	onOpenChange={(next) => {
		onOpenChange(next);
		if (!next) {
			query = '';
			tab = 'all';
			failed = false;
		}
	}}
	shortcut={null}
	title="Google Fonts"
	description="Pick a family for the site's headings."
>
	{#if previewHref}
		<link rel="stylesheet" href={previewHref} />
	{/if}
	<CommandMenu
		{items}
		{query}
		onQueryChange={(q) => (query = q)}
		filter={KEEP_ALL}
		onSelect={(item) => {
			const font = byName.get(item.value);
			if (font) onPick(font);
		}}
	>
		<CommandMenuInput
			placeholder={catalog
				? `Search ${catalog.length.toLocaleString('en-US')} Google Fonts…`
				: failed
					? "Google Fonts didn't load"
					: 'Loading Google Fonts…'}
		/>
		<CommandMenuTabs tabs={TABS} value={tab} onValueChange={(v) => (tab = v)} />
		<CommandMenuList>
			{#snippet renderItem(item)}
				<CommandMenuItem value={item.value}>
					<span
						class="min-w-0 flex-1 truncate py-1 -my-1"
						style:font-family={`"${item.value}", var(--font-sans)`}
					>
						{item.label}
					</span>
				</CommandMenuItem>
			{/snippet}
			<CommandMenuEmpty>
				{catalog
					? 'No family matches.'
					: failed
						? "The font list didn't load. Close and reopen to try again."
						: 'Loading…'}
			</CommandMenuEmpty>
		</CommandMenuList>
		<CommandMenuFooter />
	</CommandMenu>
</CommandMenuDialog>
