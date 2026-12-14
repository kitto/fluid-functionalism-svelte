<!-- Ported from mickadesign/fluid-functionalism registry/default/hooks/use-merge-split.tsx @ d26eb157 (SelectionBackgrounds) -->
<script lang="ts">
	import { motion, presence } from '#lib/motion/index.js';
	import { spring } from '#lib/springs.js';
	import { cornerDelay, mergeSpring, type SelBlock } from './use-merge-split.svelte.js';

	// Renders the selected-background blocks produced by useMergeSplitBlocks — one
	// per run, or two abutting halves mid merge/split. A block's own `opacity`
	// override (e.g. the commit ghost) applies; otherwise blocks render fully
	// opaque. Corners are driven numerically so merge/split can straighten and
	// re-round individual corners.
	let {
		blocks,
		fast = false,
	}: {
		blocks: SelBlock[];
		/** Edges on the fast spring, for a selection that follows the pointer
		 *  (a drag down the boxes): the moderate one trailed a row behind. */
		fast?: boolean;
	} = $props();
	const edge = $derived(fast ? spring.fast : mergeSpring);
</script>

{#each blocks as b (b.key)}
	<!-- A name for whatever must move these with their items (a
	     table sliding its rows). -->
	<div
		aria-hidden="true"
		data-slot="selection-fill"
		class="absolute bg-active pointer-events-none"
		{@attach motion(() => {
			const corner = b.delayCorners
				? { ...edge, delay: fast ? 0 : (b.cornerDelay ?? cornerDelay) }
				: edge;
			const opacity = b.opacity ?? 1;
			return {
				initial: b.enterFrom
					? {
							opacity,
							top: b.enterFrom.top,
							left: b.left,
							width: b.width,
							height: b.enterFrom.height,
							borderTopLeftRadius: b.enterFrom.radii[0],
							borderTopRightRadius: b.enterFrom.radii[1],
							borderBottomRightRadius: b.enterFrom.radii[2],
							borderBottomLeftRadius: b.enterFrom.radii[3],
						}
					: false,
				animate: {
					top: b.top,
					left: b.left,
					width: b.width,
					height: b.height,
					borderTopLeftRadius: b.radii[0],
					borderTopRightRadius: b.radii[1],
					borderBottomRightRadius: b.radii[2],
					borderBottomLeftRadius: b.radii[3],
					opacity,
				},
				transition: b.instant
					? { duration: 0 }
					: {
							...edge,
							borderTopLeftRadius: corner,
							borderTopRightRadius: corner,
							borderBottomRightRadius: corner,
							borderBottomLeftRadius: corner,
							opacity: { duration: 0.08 },
						},
			};
		})}
		out:presence={{
			exit: {
				opacity: 0,
				transition: b.exitInstant ? { duration: 0 } : mergeSpring.exit,
			},
		}}
	></div>
{/each}
