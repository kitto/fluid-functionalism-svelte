<!-- Ported from mickadesign/fluid-functionalism registry/base/tooltip.tsx @ 033f95e7 (TooltipPortalContainer) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setTooltipPortalContainer } from './tooltip.svelte.js';

	let { value, children }: { value: HTMLElement | null; children: Snippet } = $props();

	setTooltipPortalContainer(() => value);
</script>

{@render children()}
