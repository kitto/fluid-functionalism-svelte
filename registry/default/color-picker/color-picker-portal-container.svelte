<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 033f95e7 (ColorPickerPortalContainer) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setColorPickerPortalContainer } from './color-picker.svelte.js';

	// Allows consumers to portal popups inside a CSS-scaled ancestor so
	// menu/popover layers visually scale with the picker. ColorPickerPopover
	// also points it at its own panel, so the format menu renders inside the
	// popover's DOM.
	let { value, children }: { value: HTMLElement | null; children: Snippet } = $props();

	setColorPickerPortalContainer(() => value);
</script>

{@render children()}
