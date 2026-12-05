<!-- Ported from mickadesign/fluid-functionalism lib/docs/accent.tsx @ 033f95e7 (AccentShortcut) -->
<script lang="ts">
	/**
	 * Docs-site-only global shortcut: A cycles the accent presets (from blue
	 * when a custom color is on) and toasts the result. Same guards as the other
	 * settings shortcuts.
	 */
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { ACCENT_ORDER, ACCENT_PRESETS } from '#lib/accent.js';
	import { useAccent } from './accent.svelte.js';
	import { showShortcutToast } from './settings-toast.js';

	const accent = useAccent();

	function onKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		if (e.key !== 'a' && e.key !== 'A') return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const target = e.target instanceof HTMLElement ? e.target : null;
		if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable)
			return;
		if (
			target?.closest(
				'[role="listbox"], [role="menu"], [role="dialog"], [role="combobox"], [role="option"]',
			)
		)
			return;
		e.preventDefault();
		// Read at keypress time, so quick presses each advance one step.
		const current = accent.custom ? null : accent.preset;
		const next =
			current === null
				? ACCENT_ORDER[0]
				: ACCENT_ORDER[(ACCENT_ORDER.indexOf(current) + 1) % ACCENT_ORDER.length];
		accent.setPreset(next);
		showShortcutToast('A', `Accent set to ${ACCENT_PRESETS[next].label}`);
	}
</script>

<svelte:document onkeydown={onKeyDown} />
