<!-- Ours: the site's Hover setting around a list, with one list pinned to fluid. -->
<script lang="ts">
	import HoverModeProvider from '../../../src/lib/docs/hover-mode-provider.svelte';
	import HoverModeOverride from '../../../src/lib/docs/hover-mode-override.svelte';
	import HoverModeShortcut from '../../../src/lib/docs/hover-mode-shortcut.svelte';
	import type { HoverMode } from '../../../src/lib/docs/site-settings.js';
	import List from './List.svelte';

	let { defaultMode = 'fluid' }: { defaultMode?: HoverMode } = $props();
</script>

<HoverModeProvider {defaultMode}>
	<HoverModeShortcut />
	<List />
	<HoverModeOverride mode="fluid">
		<List testId="pinned" />
	</HoverModeOverride>
</HoverModeProvider>
