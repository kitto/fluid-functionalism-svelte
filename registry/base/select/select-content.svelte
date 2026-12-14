<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ d26eb157 (SelectContent) -->
<!-- Svelte: in the Select's collecting pass (see SelectCollector in select.ts) the content only
     renders its children, so each SelectItem hands over its value and label. Otherwise it draws
     the popup (select-content-popup.svelte). -->
<script lang="ts">
	import SelectContentPopup from './select-content-popup.svelte';
	import { useSelectCollector, type SelectContentProps } from './select.js';

	let { class: className, children, ref = $bindable(null) }: SelectContentProps = $props();

	const collecting = useSelectCollector() !== null;
</script>

{#if collecting}
	{@render children()}
{:else}
	<SelectContentPopup class={className} {children} bind:ref />
{/if}
