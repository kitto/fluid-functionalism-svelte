<!-- Ported from mickadesign/fluid-functionalism lib/docs/icon-playground.tsx @ 6c7bfa59 (IconPlaygroundProvider) -->
<script lang="ts">
	// Docs-site wrapper around the installed IconProvider: holds the active
	// library choice, feeds the matching icon map down, and binds the global
	// "press I to cycle icon library" shortcut. Installed components never
	// see any of this — they only read the resolved icons from IconProvider.
	import { untrack, type Snippet } from 'svelte';
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { IconProvider } from '#lib/icon-context/index.js';
	import { iconMap, iconLibraryOrder, type IconLibrary } from './icon-map.js';
	import { setIconPlaygroundContext } from './icon-playground.svelte.js';

	let { children, defaultLibrary = 'lucide' }: { children: Snippet; defaultLibrary?: IconLibrary } =
		$props();

	let iconLibrary = $state<IconLibrary>(untrack(() => defaultLibrary));

	// Global keyboard shortcut: I to cycle icon library
	function onKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		if (e.key !== 'i' && e.key !== 'I') return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const tag = (e.target as HTMLElement)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable)
			return;
		e.preventDefault();
		const idx = iconLibraryOrder.indexOf(iconLibrary);
		iconLibrary = iconLibraryOrder[(idx + 1) % iconLibraryOrder.length];
	}

	setIconPlaygroundContext({
		get iconLibrary() {
			return iconLibrary;
		},
		setIconLibrary: (next: IconLibrary) => {
			iconLibrary = next;
		},
	});
</script>

<svelte:document onkeydown={onKeyDown} />

<IconProvider icons={iconMap[iconLibrary]}>{@render children()}</IconProvider>
