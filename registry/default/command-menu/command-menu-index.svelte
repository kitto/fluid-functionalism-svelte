<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 033f95e7 (CommandMenuIndexContext.Provider) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setCommandMenuIndexContext } from './command-menu.svelte.js';

	// Svelte: the provider for a row's flat index. A getter, since a keyed row keeps its
	// component while the rows before it come and go.
	let { index, children }: { index: number; children: Snippet } = $props();
	setCommandMenuIndexContext(() => index);
</script>

{@render children()}
