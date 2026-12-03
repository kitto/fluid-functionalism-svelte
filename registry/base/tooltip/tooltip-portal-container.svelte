<!-- Ported from mickadesign/fluid-functionalism registry/base/tooltip.tsx @ 6c7bfa59 (TooltipPortalContainer) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setTooltipPortalContainer } from './tooltip.svelte.js';

	let { value, children }: { value: HTMLElement | null; children: Snippet } = $props();

	setTooltipPortalContainer(() => value);
</script>

{@render children()}
