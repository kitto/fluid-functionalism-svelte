<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 6c7bfa59 (TabsRowContext.Provider) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setTabsRowContext } from './command-menu.svelte.js';

	// Svelte: the provider for TabsRowContext, so CommandMenuTabs' trailing children see it.
	let { children }: { children: Snippet } = $props();
	setTabsRowContext();
</script>

{@render children()}
