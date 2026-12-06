<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (DataTableFilters) -->
<script lang="ts" module>
	import type { Table as TanStackTable } from '@tanstack/table-core';
	import type { SizeVariant } from '#lib/size-context/index.js';

	export interface DataTableFiltersProps<TData> {
		table: TanStackTable<TData>;
		size?: SizeVariant;
		class?: string;
	}
</script>

<script lang="ts" generics="TData">
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import {
		DropdownContent,
		DropdownEmpty,
		DropdownMenu,
		DropdownSearch,
		DropdownTrigger,
	} from '#lib/components/ui/dropdown/index.js';
	import { columnLabel, useFilters, type DataTableExtras } from './data-table.svelte.js';

	/** An icon button that adds a filter: its menu lists the columns that can
	 *  filter, with a search on top, and a pick adds that column's chip to
	 *  DataTableFilterChips with its editor open. Once filters are set (and a
	 *  chips row is there to show them) the button toggles that row instead:
	 *  pressed while the chips show, with a dot while they are tucked away, so
	 *  filters that still apply are never out of sight unmarked. The row's own
	 *  + adds the next filter. */
	let {
		table,
		size,
		class: className,
		add = false,
	}: DataTableFiltersProps<TData> & {
		/** The chips row's own button: a + that adds one more filter, gone once
		 *  every column that can filter has one. */
		add?: boolean;
	} = $props();

	const icons = useIcons();
	const FilterIcon = $derived(add ? icons.plus : icons.filter);
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	let open = $state(false);
	let query = $state('');
	const filters = useFilters(() => table);
	const available = $derived(
		filters.filterable.filter(({ column }) => !filters.active.some((f) => f.id === column.id)),
	);
	const q = $derived(query.trim().toLowerCase());
	const matches = $derived(
		available.filter(({ column }) => columnLabel(column).toLowerCase().includes(q)),
	);
	const label = $derived(add ? 'Add filter' : 'Filter');
	const extras = $derived(table as TanStackTable<TData> & Partial<DataTableExtras>);
	const hidden = $derived(!!extras.filtersHidden);
	const count = $derived(
		`${filters.active.length} ${filters.active.length === 1 ? 'filter' : 'filters'}`,
	);
</script>

{#if add && available.length === 0}
	<!-- nothing to add -->
{:else if !add && filters.active.length > 0 && extras.canOpenFilter?.()}
	<Tooltip content={hidden ? `Show ${count}` : 'Hide filters'}>
		{#snippet children(props)}
			<span {...props} data-slot="data-table-filters" class={cn('relative inline-flex', className)}>
				<Button
					variant="ghost"
					size={compact ? 'icon-compact' : 'icon'}
					aria-label="Filters"
					aria-pressed={!hidden}
					active={!hidden}
					onclick={() => extras._pressFiltersHidden?.(!hidden)}
				>
					<FilterIcon />
				</Button>
				{#if hidden}
					<span
						aria-hidden="true"
						class="pointer-events-none absolute top-1.5 right-1.5 size-1.5 rounded-full bg-[var(--fluid-accent,#6B97FF)]"
					></span>
				{/if}
			</span>
		{/snippet}
	</Tooltip>
{:else}
	<!-- The tooltip's trigger is a wrapper, so the button stays the menu's. -->
	<Tooltip content={label} forceOpen={open ? false : undefined}>
		{#snippet children(props)}
			<span {...props} data-slot="data-table-filters" class={cn('inline-flex', className)}>
				<DropdownMenu
					{size}
					{open}
					onOpenChange={(next: boolean) => {
						open = next;
						if (!next) query = '';
					}}
				>
					<DropdownTrigger>
						{#snippet render(triggerProps)}
							<Button
								{...triggerProps}
								variant="ghost"
								size={compact ? 'icon-compact' : 'icon'}
								aria-label={label}
								disabled={available.length === 0}
							>
								<FilterIcon />
							</Button>
						{/snippet}
					</DropdownTrigger>
					<DropdownContent align={add ? 'start' : 'end'} class="w-56">
						<DropdownSearch
							value={query}
							onValueChange={(next: string) => (query = next)}
							placeholder="Filter by…"
						/>
						{#each matches as { column }, i (column.id)}
							<MenuItem
								index={i}
								icon={column.columnDef.meta?.icon}
								label={columnLabel(column)}
								onSelect={() => extras.openFilter?.(column.id)}
							/>
						{/each}
						{#if matches.length === 0}<DropdownEmpty>No columns match</DropdownEmpty>{/if}
					</DropdownContent>
				</DropdownMenu>
			</span>
		{/snippet}
	</Tooltip>
{/if}
