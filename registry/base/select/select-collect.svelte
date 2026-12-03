<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ 6c7bfa59 (collectSelectItems) -->
<!-- Svelte: SelectContent's collecting pass (see SelectCollector in select.ts), for upstream's
     walk of the children. It renders the content's children with the collector in context, so
     each SelectItem hands its value and label to the Select and draws nothing. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setSelectCollector, useSelectContext } from './select.js';

	let { children }: { children: Snippet } = $props();

	const select = useSelectContext();
	setSelectCollector({ add: select.collect });
</script>

{@render children()}
