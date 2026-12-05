<!-- Ported from mickadesign/fluid-functionalism lib/docs/shape-shortcut.tsx @ 033f95e7 (ShapeShortcut) -->
<script lang="ts">
	/**
	 * Docs-site-only global shortcut: R cycles the radius variant. Mount once
	 * inside ShapeProvider. Lives here (not in the installed shape-context) so
	 * consumer apps never get a bare-keypress listener on document.
	 */
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { useShapeContext } from '#lib/shape-context/index.js';
	import { SETTING_VALUES } from './site-settings.js';

	// Cycles in the order the settings panel lists the shapes.
	const shapeOrder = SETTING_VALUES.shape;
	const ctx = useShapeContext();

	function onKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		if (e.key !== 'r' && e.key !== 'R') return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const tag = (e.target as HTMLElement)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable)
			return;
		e.preventDefault();
		const idx = shapeOrder.indexOf(ctx.shape);
		ctx.setShape(shapeOrder[(idx + 1) % shapeOrder.length]);
	}
</script>

<svelte:document onkeydown={onKeyDown} />
