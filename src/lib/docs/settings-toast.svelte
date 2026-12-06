<!-- Ported from mickadesign/fluid-functionalism lib/docs/settings-toast.tsx @ 033f95e7 (SettingsToast) -->
<script lang="ts">
	/**
	 * Docs-site-only confirmation toast (Sonner): when one of the global settings
	 * shortcuts (T theme / R radius / S size / I icons) changes a value, the new
	 * value is announced in a success toast at the bottom center. Pointer-driven
	 * changes through the right panel's selects stay silent — the panel itself
	 * already shows the result. Mount once in the root layout, inside all the
	 * setting providers.
	 */
	import { Toaster } from 'svelte-sonner';
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { useShapeContext } from '#lib/shape-context/index.js';
	import { useSizeContext } from '#lib/size-context/index.js';
	import { useThemeContext } from '#lib/site/theme-context.svelte.js';
	import { iconLibraryLabels, useIconLibrary } from './icon-playground.svelte.js';
	import { showShortcutToast } from './settings-toast.js';

	/** Which right-panel setting each global shortcut key drives. */
	const shortcutSettings = {
		t: 'theme',
		r: 'shape',
		s: 'size',
		i: 'icons',
	} as const;

	type Setting = (typeof shortcutSettings)[keyof typeof shortcutSettings];

	/** Display label of the shortcut key for each setting (shown in the toast). */
	const settingKeys: Record<Setting, string> = {
		theme: 'T',
		shape: 'R',
		size: 'S',
		icons: 'I',
	};

	// A shortcut keydown and the context update it causes land within a frame or
	// two of each other; the window only exists so a stale keypress can't claim a
	// later pointer-driven change (e.g. picking from the select with the mouse).
	const MATCH_WINDOW_MS = 300;

	const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

	const themeCtx = useThemeContext();
	const shapeCtx = useShapeContext();
	const sizeCtx = useSizeContext();
	const iconCtx = useIconLibrary();

	// Last shortcut keypress that could have caused a settings change. A plain
	// variable — recording it must not re-render, and the change effect below
	// reads it synchronously.
	let pending: { setting: Setting; at: number } | null = null;

	function onKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		const setting = shortcutSettings[e.key.toLowerCase() as keyof typeof shortcutSettings];
		if (!setting) return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		// Mirror the shortcut guards: keys typed into fields or open popups
		// (select typeahead) never trigger the shortcuts, so they must not
		// claim the resulting change either. (e.target can be the document
		// itself, which has no closest() — hence the instanceof check.)
		const target = e.target instanceof HTMLElement ? e.target : null;
		if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable)
			return;
		if (
			target?.closest(
				'[role="listbox"], [role="menu"], [role="dialog"], [role="combobox"], [role="option"]',
			)
		)
			return;
		pending = { setting, at: e.timeStamp };
	}

	// Detect which setting changed and, if a matching shortcut was just
	// pressed, surface the new value. First run only seeds the previous values.
	let prev: { theme: string; shape: string; size: string; iconLibrary: string } | null = null;
	$effect(() => {
		const theme = themeCtx.theme;
		const shape = shapeCtx.shape;
		const size = sizeCtx.size;
		const iconLibrary = iconCtx.iconLibrary;
		const before = prev;
		prev = { theme, shape, size, iconLibrary };
		if (!before) return;

		let changed: { setting: Setting; message: string } | null = null;
		if (theme !== before.theme)
			changed = { setting: 'theme', message: `Theme set to ${capitalize(theme)}` };
		else if (shape !== before.shape)
			changed = { setting: 'shape', message: `Radius set to ${capitalize(shape)}` };
		else if (size !== before.size)
			changed = { setting: 'size', message: `Size set to ${capitalize(size)}` };
		else if (iconLibrary !== before.iconLibrary)
			changed = {
				setting: 'icons',
				message: `Icons set to ${iconLibraryLabels[iconLibrary]}`,
			};
		if (!changed) return;

		const last = pending;
		if (!last || last.setting !== changed.setting || performance.now() - last.at > MATCH_WINDOW_MS)
			return;
		pending = null;
		showShortcutToast(settingKeys[changed.setting], changed.message);
	});
</script>

<svelte:document onkeydown={onKeyDown} />

<Toaster position="bottom-center" />
