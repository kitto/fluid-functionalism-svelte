<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (skeletonFor) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import {
		SKELETON_BAR_RADIUS,
		SKELETON_BOX_RADIUS,
		SKELETON_BOX_RADIUS_COMPACT,
		SKELETON_FILL,
		SKELETON_WIDTHS,
		type ShapeVariantKey,
	} from './data-table.svelte.js';

	/** A cell's skeleton: the checkbox's square in the selection column, nothing
	 *  for the row menu, otherwise a bar centered in the line box (a skeleton
	 *  the size of the text it stands in for). */
	let {
		columnId,
		row,
		col,
		shape,
		compact,
	}: { columnId: string; row: number; col: number; shape: ShapeVariantKey; compact: boolean } =
		$props();
</script>

{#if columnId !== 'actions' && columnId !== 'drag'}
	<span class="flex h-[1lh] items-center">
		{#if columnId === 'select'}
			<!-- The Checkbox's own size and corners on each step (16px / 5px,
			     14px / 4px compact, square when sharp). -->
			<Skeleton
				class={cn(
					SKELETON_FILL,
					compact ? 'size-[14px]' : 'size-4',
					(compact ? SKELETON_BOX_RADIUS_COMPACT : SKELETON_BOX_RADIUS)[shape],
				)}
			/>
		{:else}
			<Skeleton
				class={cn(SKELETON_FILL, 'h-2.5', SKELETON_BAR_RADIUS[shape])}
				style="width: {SKELETON_WIDTHS[(row * 3 + col) % SKELETON_WIDTHS.length]}%"
			/>
		{/if}
	</span>
{/if}
