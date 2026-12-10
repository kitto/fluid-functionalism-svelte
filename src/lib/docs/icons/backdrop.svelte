<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (Backdrop) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { GRAIN, useTileRadius } from './sections.svelte.js';

	let {
		art,
		children,
		class: className,
	}: { art: string; children: Snippet; class?: string } = $props();

	const radius = useTileRadius();
</script>

<div
	class={cn('relative aspect-[3/4] overflow-hidden', className)}
	style:background={art}
	style:border-radius={radius.tile}
>
	<div
		class="pointer-events-none absolute inset-0 opacity-60 mix-blend-overlay"
		style:background-image={GRAIN}
	></div>
	{@render children()}
</div>
