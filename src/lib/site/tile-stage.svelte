<!-- Ported from mickadesign/fluid-functionalism app/components/bento-grid.tsx @ d26eb157 (TileStage) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';

	/**
	 * How many tiles render their live preview from the start (bands 1 and 2,
	 * the first screen at xl) is the grid's EAGER_TILES. The rest mount as
	 * they come within LAZY_MARGIN of the viewport: a live preview brings its
	 * hover hooks, observers and loops, and a visitor who never scrolls
	 * shouldn't pay for thirty of them. Mounted once, a tile stays mounted.
	 */
	const LAZY_MARGIN = '1200px 0px';

	let { eager, children }: { eager: boolean; children: Snippet } = $props();

	// Svelte: read once; a tile that starts lazy mounts through the observer.
	// svelte-ignore state_referenced_locally
	let mounted = $state(eager);

	// An attachment for upstream's ref + effect: it re-runs once `mounted`
	// flips, which disconnects the observer.
	function observe(node: HTMLDivElement) {
		if (mounted) return;
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) mounted = true;
			},
			{ rootMargin: LAZY_MARGIN },
		);
		io.observe(node);
		return () => io.disconnect();
	}
</script>

<div
	{@attach observe}
	class={cn(
		'reveal-scroll flex size-full min-h-0 items-center justify-center',
		// Below md the rows size to their previews: an empty stage holds
		// roughly a preview's height so tiles don't all crowd into the
		// margin at once and mount together.
		!mounted && 'max-md:min-h-[200px]',
	)}
>
	{#if mounted}{@render children()}{/if}
</div>
