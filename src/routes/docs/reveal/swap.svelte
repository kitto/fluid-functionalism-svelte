<!-- Ported from mickadesign/fluid-functionalism app/docs/reveal/demos.tsx @ 033f95e7 (Swap) -->
<script lang="ts">
	/** A skeleton and its real block in 1 `reveal-swap` cell: the skeleton
	 *  stays mounted and fades out as the block fades in on top of it. With no
	 *  `ready` (the landing page's product shot, not loading) the skeleton is
	 *  skipped entirely. */
	import type { Snippet } from 'svelte';

	let { ready, skeleton, children }: { ready?: boolean; skeleton: Snippet; children: Snippet } =
		$props();
</script>

{#if ready === undefined}
	{@render children()}
{:else}
	<div class="reveal-swap">
		{@render skeleton()}
		{#if ready}{@render children()}{/if}
	</div>
{/if}
