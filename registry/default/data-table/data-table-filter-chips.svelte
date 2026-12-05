<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (DataTableFilterChips) -->
<script lang="ts" generics="TData">
	import type { Snippet } from 'svelte';
	import type { Column, Table as TanStackTable } from '@tanstack/table-core';
	import { animate } from 'motion';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import { TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import RowReveal from './row-reveal.svelte';
	import RevealItem from './reveal-item.svelte';
	import FilterChip from './filter-chip.svelte';
	import DataTableFilters, { type DataTableFiltersProps } from './data-table-filters.svelte';
	import {
		ITEM_HIDDEN,
		columnLabel,
		leadingGutter,
		useFilters,
		type DataTableExtras,
		type DataTableFilterValue,
	} from './data-table.svelte.js';

	/** The filters set on the table, one chip each (the column, what it
	 *  matches, the value, and × to remove it), on a row of their own between
	 *  the toolbar and the table, ended by a + that adds one more. Renders
	 *  nothing while no filter is set. Each
	 *  column filters by its kind (see `meta.filter`): text it contains,
	 *  options to pick, a number range, or a range of days. */
	let {
		table,
		size,
		class: className,
		children,
	}: DataTableFiltersProps<TData> & {
		/** Actions about the table's state (a Save view button), right after
		 *  the + that adds a filter. They ride the row and never bring it: with
		 *  no filter set the row stays away, whatever else changed (a moved or
		 *  hidden column, a sort), so reordering a column doesn't push the table
		 *  down under a lone + and a button. */
		children?: Snippet;
	} = $props();

	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const filters = useFilters(() => table);
	const extras = $derived(table as TanStackTable<TData> & Partial<DataTableExtras>);
	const request = $derived(extras.filterRequest ?? null);
	$effect(() => {
		const register = extras._registerChips;
		register?.(true);
		return () => register?.(false);
	});
	// Tucked away by its button (DataTableFilters). With no filter left
	// there is nothing to tuck: the next one shows.
	const hidden = $derived(!!extras.filtersHidden);
	const none = $derived(filters.active.length === 0);
	$effect(() => {
		if (none && hidden) extras.setFiltersHidden?.(false);
	});

	const set = (column: Column<TData, unknown>, value: DataTableFilterValue | undefined) => {
		column.setFilterValue(value);
		table.setPageIndex(0);
	};
	// Past a selection column, the row steps in with the title, to the first
	// data column's text.
	const gutter = $derived(leadingGutter(table));

	// A chip added or removed: the ones after it, and the +, slide to their
	// new places from where they were (offsets, which ignore transforms).
	let rowRef = $state<HTMLDivElement | null>(null);
	let places = new Map<string, { left: number; top: number }>();
	const reduceMotion = useReducedMotion();
	const order = $derived(filters.active.map((f) => f.id).join('\n'));
	let lastOrder = '';
	// Read on every change, so the places are the ones just before a change
	// (a chip's own width springs as its value changes, and what follows it
	// moves with it); only a change to which chips there are slides anything.
	$effect(() => {
		const current = order;
		void filters.active;
		const row = rowRef;
		const before = places;
		const next = new Map<string, { left: number; top: number }>();
		places = next;
		const changed = lastOrder !== current;
		lastOrder = current;
		if (!row) return;
		row.querySelectorAll<HTMLElement>('[data-reveal-item]').forEach((el) => {
			// One on its way out is out of the flow, where it was.
			if (el.style.position === 'absolute') return;
			const at = { left: el.offsetLeft, top: el.offsetTop };
			next.set(el.dataset.revealItem!, at);
			const old = before.get(el.dataset.revealItem!);
			if (!changed || !old || reduceMotion()) return;
			const dx = old.left - at.left;
			const dy = old.top - at.top;
			if (!dx && !dy) return;
			// The start, set before this frame paints: animate() applies its
			// first keyframe on the next one, which showed it in place for a frame.
			el.style.transform = `translate(${dx}px, ${dy}px)`;
			animate(el, { x: [dx, 0], y: [dy, 0] }, spring.moderate).then(() => {
				el.style.transform = '';
			});
		});
	});
	// A chip on its way out blurs where it was: its inner box carries the
	// enter, so the exit goes on the outer one (popLayout: out of the flow
	// at once, while the rest slide into its room).
	const exit = $derived(
		reduceMotion()
			? { opacity: 0 }
			: { ...ITEM_HIDDEN, transition: { ...spring.moderate.exit, ease: 'easeIn' as const } },
	);
</script>

<RowReveal show={filters.active.length > 0 && !hidden}>
	<!-- Past a selection column the chips start where the first data
	     column does, 28px in (past the boxes), like the title: the edge
	     they share with the table when there are no boxes.
	     Positioned: a chip on its way out is lifted out of the flow
	     against this box. -->
	<div
		bind:this={rowRef}
		data-slot="data-table-filter-chips"
		class={cn('relative flex flex-wrap items-center gap-1', gutter, className)}
	>
		<!-- One bubble for the row: it glides from chip to chip. -->
		<TooltipGroup>
			{#each filters.active as f, i (f.id)}
				{@const entry = filters.filterable.find(({ column }) => column.id === f.id)}
				{#if entry}
					<!-- The chip asked for opens its editor; the count remounts it if it
					     was already there. -->
					{@const asked = request?.id === f.id}
					<RevealItem id={f.id} order={i} {exit}>
						{#key asked ? `${f.id}:${request?.n}` : f.id}
							<FilterChip
								label={columnLabel(entry.column)}
								filter={entry.filter}
								value={f.value as Exclude<DataTableFilterValue, string>}
								autoOpen={asked}
								{compact}
								{size}
								onChange={(value) => set(entry.column, value)}
								onRemove={() => set(entry.column, undefined)}
							/>
						{/key}
					</RevealItem>
				{/if}
			{/each}
			<!-- After the chips: the + ends the run. (Its id starts with a
			     space, as the one after it: no column's id can be the same.) -->
			<RevealItem id=" add" order={filters.active.length} after>
				<DataTableFilters {table} {size} add />
			</RevealItem>
		</TooltipGroup>
		{#if children}
			<RevealItem id=" more" order={filters.active.length} after>
				{@render children()}
			</RevealItem>
		{/if}
	</div>
</RowReveal>
