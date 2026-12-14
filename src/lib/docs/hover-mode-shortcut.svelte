<!-- Ported from mickadesign/fluid-functionalism lib/docs/hover-mode.tsx @ d26eb157 (HoverModeShortcut) -->
<script lang="ts">
	/**
	 * Docs-site-only global shortcut: H flips the hover and toasts the result.
	 * Same guards as the other settings shortcuts: no modifiers, and fields and
	 * open popups own their keys.
	 */
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { HOVER_MODES } from './site-settings.js';
	import { HOVER_MODE_LABELS, useHoverModeSetting } from './hover-mode.svelte.js';
	import { showShortcutToast } from './settings-toast.js';

	const setting = useHoverModeSetting();

	function onKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		if (e.key !== 'h' && e.key !== 'H') return;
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
		// Read at keypress time, so quick presses each flip once.
		const next = HOVER_MODES[(HOVER_MODES.indexOf(setting.mode) + 1) % HOVER_MODES.length];
		setting.setMode(next);
		showShortcutToast('H', `Hover set to ${HOVER_MODE_LABELS[next]}`);
	}
</script>

<svelte:document onkeydown={onKeyDown} />
