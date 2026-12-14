<!-- Ported from mickadesign/fluid-functionalism lib/docs/hover-mode.tsx @ d26eb157 (HoverModeOverride) -->
<script lang="ts">
	/** Pins a subtree to one hover whatever the setting says: the fluid hover
	 *  page's demos exist to show the glide. */
	import type { Snippet } from 'svelte';
	import type { HoverMode } from './site-settings.js';
	import { getHoverModeContext, setHoverModeContext } from './hover-mode.svelte.js';

	let { mode, children }: { mode: HoverMode; children: Snippet } = $props();

	const parent = getHoverModeContext();
	setHoverModeContext({
		get mode() {
			return mode;
		},
		setMode: (next: HoverMode) => parent?.setMode(next),
	});
</script>

{@render children()}
