<!-- Ported from mickadesign/fluid-functionalism lib/docs/heading-font.tsx @ d26eb157 (HeadingFontShortcut) -->
<script lang="ts">
	/**
	 * Docs-site-only global shortcut: F cycles the heading fonts on offer and
	 * toasts the result. Mount once inside HeadingFontProvider. Same guards as
	 * the other settings shortcuts: no modifiers, and fields and open popups own
	 * their keys.
	 */
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { headingFontLabel, useHeadingFont } from './heading-font.svelte.js';
	import { showShortcutToast } from './settings-toast.js';

	const ctx = useHeadingFont();

	function onKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		if (e.key !== 'f' && e.key !== 'F') return;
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
		// Read at keypress time: the context is a live view.
		const next = ctx.fonts[(ctx.fonts.indexOf(ctx.font) + 1) % ctx.fonts.length];
		ctx.setFont(next);
		showShortcutToast('F', `Heading font set to ${headingFontLabel(next, ctx.custom)}`);
	}
</script>

<svelte:document onkeydown={onKeyDown} />
