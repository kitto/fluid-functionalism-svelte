<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (ColumnMenuRow) -->
<script lang="ts" module>
	import type { Column } from '@tanstack/table-core';
	import type { reorderGroup } from '#lib/motion/index.js';

	export interface ColumnMenuRowProps<TData> {
		column: Column<TData, unknown>;
		index: number;
		onToggle: () => void;
		onMove: (delta: -1 | 1) => void;
		onDragEnd: () => void;
		/** The list a dragged row can't leave. */
		bounds: () => HTMLDivElement | null;
		/** Svelte: the Reorder.Group the row is an item of. */
		reorder: ReturnType<typeof reorderGroup<string>>;
	}
</script>

<script lang="ts" generics="TData">
	import { spring } from '#lib/springs.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { dragControls } from '#lib/motion/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { columnLabel } from './data-table.svelte.js';

	/** One row of the Columns menu: a grip to drag it by, the column's icon and
	 *  name, and the check that shows or hides it. Rows spring between places
	 *  on spring.fast while one is dragged. */
	let { column, index, onToggle, onMove, onDragEnd, bounds, reorder }: ColumnMenuRowProps<TData> =
		$props();
	const icons = useIcons();
	const Grip = $derived(icons['grip-vertical']);
	const controls = dragControls();
</script>

<!-- Capture, so Alt + ↑ / ↓ moves the row before the menu reads the
     arrow as a move of focus. -->
<div
	role="presentation"
	class="relative"
	{@attach reorder.item(() => ({
		value: column.id,
		dragListener: false,
		dragControls: controls,
		// A row stays inside the list: no dragging past the first or last
		// row, and no rubber band beyond them.
		dragConstraints: bounds,
		// Released, motion would settle the row with its own drag inertia (a
		// 750ms glide on a soft bounce), ignoring `transition`. Taking over
		// the row's y right after puts the drop on spring.fast, like the
		// swaps.
		release: spring.fast,
		onDragEnd,
		// Rows travel one row height as they swap: the fast tier.
		transition: spring.fast,
	}))}
	onkeydowncapture={(e) => {
		if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
		e.preventDefault();
		e.stopPropagation();
		onMove(e.key === 'ArrowUp' ? -1 : 1);
	}}
>
	<MenuItem
		{index}
		icon={column.columnDef.meta?.icon}
		label={columnLabel(column)}
		checked={column.getIsVisible()}
		onSelect={onToggle}
	>
		{#snippet leading()}
			<span
				aria-hidden="true"
				onpointerdown={(e) => {
					e.preventDefault();
					controls.start(e);
				}}
				class="-ml-1 flex cursor-grab touch-none items-center text-muted-foreground transition-colors duration-80 hover:text-foreground active:cursor-grabbing"
			>
				<Grip size={14} />
			</span>
		{/snippet}
	</MenuItem>
</div>
