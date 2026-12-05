<!-- Ported from mickadesign/fluid-functionalism lib/docs/hover-mode.tsx @ 033f95e7 (HoverModeProvider) -->
<script lang="ts">
	/**
	 * Docs-site-only: which hover every list on the site runs, fluid or
	 * standard, set from the right panel or H. The site's `#lib/hooks/use-fluid-hover`
	 * and `#lib/components/ui/fluid-hover-highlight` shims read it and hand each
	 * component the matching implementation, the same files an install from
	 * `r/` or `r/standard/` gets. Saved in the `ff_hover` cookie; SettingsRestore
	 * reads it back.
	 */
	import { untrack, type Snippet } from 'svelte';
	import { hoverModeCookie, type HoverMode } from './site-settings.js';
	import { setHoverModeContext } from './hover-mode.svelte.js';

	let { defaultMode, children }: { defaultMode: HoverMode; children: Snippet } = $props();

	let mode = $state(untrack(() => defaultMode));

	setHoverModeContext({
		get mode() {
			return mode;
		},
		setMode: (next: HoverMode) => {
			mode = next;
			document.cookie = hoverModeCookie(next);
		},
	});
</script>

{@render children()}
