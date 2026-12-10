<!-- Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ d26eb157 (ComboboxItemIndexContext.Provider) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setComboboxItemIndex } from './combobox.js';

	// Svelte: the provider each rendered row sits in, so it learns its index from the list.
	let { index, children }: { index: number; children: Snippet } = $props();

	setComboboxItemIndex(() => index);
</script>

{@render children()}
