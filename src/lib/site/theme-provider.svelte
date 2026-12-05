<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/theme-context.tsx @ 033f95e7 (ThemeProvider) -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { setThemeContext, swapTheme, themeOrder, type Theme } from './theme-context.svelte.js';

	let { children, defaultTheme = 'system' }: { children: Snippet; defaultTheme?: Theme } = $props();

	let theme = $state<Theme>(untrack(() => defaultTheme));
	// The first application (mount) swaps silently: only a theme the user
	// picks cross-fades.
	let hasApplied = false;

	// Single source of truth for the DOM side effects: swap the root classes.
	$effect(() => {
		const next = theme;
		const root = document.documentElement;
		const apply = () => {
			root.classList.remove('light', 'dark');
			if (next !== 'system') root.classList.add(next);
		};
		// Svelte: app.html's head script already put the saved theme on <html>, and the
		// saved value reaches this provider just after mount (settings-restore.svelte).
		// Neither that first run nor a value <html> already shows touches the page.
		const showing = root.classList.contains('dark')
			? 'dark'
			: root.classList.contains('light')
				? 'light'
				: 'system';
		if (!hasApplied || showing === next) {
			hasApplied = true;
			return;
		}
		swapTheme(apply);
	});

	// Global keyboard shortcut: T to cycle theme
	function onKeyDown(e: KeyboardEvent) {
		if (e.key !== 't' && e.key !== 'T') return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const tag = (e.target as HTMLElement)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable)
			return;
		// Focus inside a keyboard scope (an embedded preview marked
		// data-keyboard-scope): the keys belong to what's in it.
		if ((e.target as Element | null)?.closest?.('[data-keyboard-scope]')) return;
		e.preventDefault();
		// Just advance the state — the effect above applies the DOM.
		theme = themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length];
	}

	setThemeContext({
		get theme() {
			return theme;
		},
		setTheme: (next: Theme) => {
			theme = next;
		},
	});
</script>

<svelte:document onkeydown={onKeyDown} />

{@render children()}
