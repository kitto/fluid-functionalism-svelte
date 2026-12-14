<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (WeightScope) -->
<script lang="ts">
	/** The weights section's tiles: where a section-scoped stroke applies. Its
	 *  wrapper has no box of its own, so the tiles stay in the page's grid. */
	import type { Snippet } from 'svelte';
	import { setPageStroke, usePageStroke, useScopedStroke } from './sections.svelte.js';

	let { children }: { children: Snippet } = $props();

	const scoped = useScopedStroke();
	const page = usePageStroke();
	// Svelte: set either way; without a scoped stroke it passes the page's on.
	setPageStroke({
		get stroke() {
			return scoped ? scoped.stroke : page.stroke;
		},
	});
</script>

{#if scoped}
	<div
		class="stroke-weight contents"
		style:--w-normal={scoped.vars.normal}
		style:--w-semibold={scoped.vars.semibold}
		style:--w-bold={scoped.vars.bold}
	>
		{@render children()}
	</div>
{:else}
	{@render children()}
{/if}
