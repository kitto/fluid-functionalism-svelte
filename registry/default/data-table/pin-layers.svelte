<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (PinLayers) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import type { PinInfo } from './data-table.svelte.js';

	/** A pinned cell's own surface: the page background, always there, and
	 *  the hairline at the pinned columns' edge, which fades with `--ff-pin`
	 *  (only while content passes under). The row's fills are drawn over the
	 *  frozen columns as a whole (see the overlay in DataTable). */
	let { pin, children }: { pin: PinInfo; children?: Snippet } = $props();
</script>

<span aria-hidden="true" class="pointer-events-none absolute inset-0 -z-[1]">
	<!-- 1px past its far side (and the table's clipped left edge): at a
	     fractional position each cell's fill snaps to the pixel grid on
	     its own, which left a hairline between two pinned cells where
	     text scrolling under showed through. Only ever under the NEXT
	     cell, which paints later: reaching back over the previous one
	     cut a 1px line of page color through its hover and selection. -->
	<span
		data-pin-bg=""
		class={cn(
			'absolute inset-y-0 left-0 right-0 bg-background',
			// Not the table's last column either: nothing follows it, and a
			// pixel past the table's end is a pixel of sideways scroll, which
			// read as "content under the frozen column" on a table that fits.
			!(pin.side === 'left' && pin.edge) && !(pin.side === 'right' && pin.outer) && '-right-px',
			pin.side === 'left' && pin.outer && '-left-px',
		)}
	></span>
	{@render children?.()}
	{#if pin.edge}
		<!-- The rule is a span inside the edge cell. A see-through tint of
		     the text color, not the rows' (opaque, light) rule color: that
		     one vanished over a selected or hovered row's fill, where this
		     darkens whatever is under it. -->
		<span
			class={cn(
				'absolute inset-y-0 w-px bg-foreground/[0.08] opacity-(--ff-pin)',
				pin.side === 'left' ? 'right-0' : 'left-0',
			)}
		></span>
	{/if}
</span>
