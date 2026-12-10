<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ d26eb157 (collectSelectItems) -->
<!-- Svelte: the Select's collecting pass (see SelectCollector in select.ts), for upstream's
     walk of the children. It renders the Select's children with the collector in context, so
     each SelectItem hands its value and label to the Select, and every Select part draws nothing. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setSelectCollector, useSelectContext } from './select.js';

	let { children }: { children: Snippet } = $props();

	const select = useSelectContext();
	setSelectCollector({ add: select.collect });
</script>

{@render children()}
