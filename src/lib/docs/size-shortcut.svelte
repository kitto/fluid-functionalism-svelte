<!-- Ported from mickadesign/fluid-functionalism lib/docs/size-shortcut.tsx @ 6c7bfa59 (SizeShortcut) -->
<script lang="ts">
	/**
	 * Docs-site-only global shortcut: S toggles the size variant. Mount once
	 * inside SizeProvider. Lives here (not in the installed size-context) so
	 * consumer apps never get a bare-keypress listener on document.
	 */
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { useSizeContext } from '#lib/size-context/index.js';

	const ctx = useSizeContext();

	function onKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		if (e.key !== 's' && e.key !== 'S') return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const target = e.target as HTMLElement | null;
		if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable)
			return;
		// Don't steal "s" from an open popup's typeahead ("System", "Sort by",
		// …) — select/menu/dialog content owns the key while it has focus.
		if (
			target?.closest?.(
				'[role="listbox"], [role="menu"], [role="dialog"], [role="combobox"], [role="option"]',
			)
		)
			return;
		e.preventDefault();
		ctx.setSize(ctx.size === 'default' ? 'compact' : 'default');
	}
</script>

<svelte:document onkeydown={onKeyDown} />
