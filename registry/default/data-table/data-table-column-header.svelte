<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (DataTableColumnHeader) -->
<script lang="ts" module>
	import type { Column } from '@tanstack/table-core';
	export interface DataTableColumnHeaderProps<TData, TValue> {
		column: Column<TData, TValue>;
		title: string;
		class?: string;
	}
</script>

<script lang="ts" generics="TData, TValue">
	import type { Table as TanStackTable } from '@tanstack/table-core';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons, type IconComponent } from '#lib/icon-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import {
		DropdownContent,
		DropdownMenu,
		DropdownTrigger,
	} from '#lib/components/ui/dropdown/index.js';
	import { useIsMac } from '#lib/components/ui/command-menu/index.js';
	import HeaderLabel from './header-label.svelte';
	import {
		LEADING_COLUMNS,
		canReorder,
		moveColumn,
		useHeaderMenuContext,
		type DataTableExtras,
	} from './data-table.svelte.js';

	/** A column's header: its title, and a menu on click with what the column
	 *  can do (sort either way, add a filter, move left or right, freeze the
	 *  columns up to it). Shift-click still adds the column to the sort.
	 *  Columns that can do none of it render the title alone. */
	let { column, title, class: className }: DataTableColumnHeaderProps<TData, TValue> = $props();

	// The sort glyph swaps like every icon swap in the library: the arriving
	// glyph rides the fast tier, the leaving one its exit, with a touch of blur.
	const SHOWN = { opacity: 1, scale: 1, filter: 'blur(0px)' };
	const HIDDEN = { opacity: 0, scale: 0.6, filter: 'blur(4px)' };
	const enter = {
		type: 'tween' as const,
		duration: spring.fast.duration,
		ease: 'easeOut' as const,
	};
	const leave = { type: 'tween' as const, ...spring.fast.exit, ease: 'easeIn' as const };

	const icons = useIcons();
	const isMac = $derived.by(useIsMac());
	const alt = $derived(isMac ? '⌥' : 'Alt');
	const shape = useShape();
	const Arrow = $derived(icons['arrow-up']);
	const ctx = useHeaderMenuContext();
	const table = $derived(ctx?.table as TanStackTable<TData> | undefined);
	let menuOpen = $state(false);
	let buttonRef = $state<HTMLButtonElement | null>(null);
	// The table keeps this header pressed while its menu is open.
	$effect(() => {
		if (!menuOpen || !ctx) return;
		const columnId = column.id;
		const report = ctx.onMenuOpenChange;
		report(columnId, true);
		return () => report(columnId, false);
	});

	const icon = $derived(column.columnDef.meta?.icon);
	const col = $derived(column as unknown as Column<TData, unknown>);
	const canSort = $derived(column.getCanSort());
	const canFilter = $derived(
		!!table && !!(table as Partial<DataTableExtras>).canOpenFilter?.() && column.getCanFilter(),
	);
	// Moving follows the table's reorderColumns; the neighbors are the
	// visible columns that move too.
	const movable = $derived(!!table && !!ctx?.reorder && canReorder(col));
	const order = $derived(
		movable
			? table!
					.getVisibleLeafColumns()
					.filter(canReorder)
					.map((c) => c.id)
			: [],
	);
	const at = $derived(order.indexOf(column.id));
	const canPin = $derived(!!table && column.getCanPin() && column.getIsPinned() !== 'right');
	const leftPins = $derived(table?.getState().columnPinning.left ?? []);
	const frozenHere = $derived(leftPins[leftPins.length - 1] === column.id);
	const hasMenu = $derived(!!table && (canSort || canFilter || movable || canPin));

	const sorted = $derived(column.getIsSorted());

	const move = (place: 'before' | 'after') => {
		const refId = order[place === 'before' ? at - 1 : at + 1];
		if (!table || !refId) return;
		(table as Partial<DataTableExtras>).captureLayout?.();
		moveColumn(table, column.id, refId, place);
	};
	const freeze = () => {
		if (!table) return;
		(table as Partial<DataTableExtras>).captureLayout?.();
		if (frozenHere) {
			// Unfreeze: the selection boxes stay put, the rest scroll.
			table.setColumnPinning((old) => ({
				...old,
				left: LEADING_COLUMNS.includes(column.id)
					? []
					: (old.left ?? []).filter((id) => LEADING_COLUMNS.includes(id)),
			}));
			return;
		}
		const right = new Set(table.getState().columnPinning.right ?? []);
		const ids = table
			.getVisibleLeafColumns()
			.map((c) => c.id)
			.filter((id) => !right.has(id));
		table.setColumnPinning((old) => ({ ...old, left: ids.slice(0, ids.indexOf(column.id) + 1) }));
	};

	type Item = {
		label: string;
		icon?: IconComponent;
		onSelect: () => void;
		disabled?: boolean;
		shortcut?: string[];
	};
	const items = $derived.by(() => {
		const items: Item[] = [];
		if (canSort) {
			items.push(
				{
					label: 'Sort ascending',
					icon: icons['arrow-up'],
					onSelect: () => column.toggleSorting(false),
				},
				{
					label: 'Sort descending',
					icon: icons['arrow-down'],
					onSelect: () => column.toggleSorting(true),
				},
			);
			if (sorted)
				items.push({ label: 'Clear sort', icon: icons.x, onSelect: () => column.clearSorting() });
		}
		if (canFilter)
			items.push({
				label: 'Filter',
				icon: icons.filter,
				onSelect: () => (table as Partial<DataTableExtras>).openFilter?.(column.id),
			});
		if (movable) {
			items.push(
				// The keys that do the same from the focused header.
				{
					label: 'Move left',
					icon: icons['arrow-left'],
					onSelect: () => move('before'),
					disabled: at <= 0,
					shortcut: [alt, '←'],
				},
				{
					label: 'Move right',
					icon: icons['arrow-right'],
					onSelect: () => move('after'),
					disabled: at === -1 || at >= order.length - 1,
					shortcut: [alt, '→'],
				},
			);
		}
		if (canPin)
			items.push({
				label: frozenHere ? 'Unfreeze columns' : 'Freeze up to here',
				icon: icons['panel-left'],
				onSelect: freeze,
			});
		return items;
	});
	const arrowMotion = (): MotionProps => ({
		initial: false,
		animate: sorted ? { ...SHOWN, rotate: sorted === 'desc' ? 180 : 0 } : { ...HIDDEN, rotate: 0 },
		transition: sorted ? { ...enter, rotate: spring.moderate } : leave,
	});
</script>

{#snippet label()}
	{#if icon}
		{@const Icon = icon}
		<Icon size={14} aria-hidden="true" class="shrink-0" />
	{/if}
	<!-- Ends in an ellipsis when the column is squeezed narrower. -->
	<span class="min-w-0 truncate">{title}</span>
{/snippet}

{#snippet button()}
	<button
		bind:this={buttonRef}
		type="button"
		aria-haspopup={hasMenu ? 'menu' : undefined}
		aria-expanded={hasMenu ? menuOpen : undefined}
		onclick={(e) => {
			// Shift-click adds the column to the sort, as before; a plain click
			// opens the column's menu.
			if (e.shiftKey && canSort) column.toggleSorting(undefined, true);
			else if (hasMenu) menuOpen = true;
			else column.toggleSorting();
		}}
		class={cn(
			'group/sort inline-flex max-w-full cursor-pointer items-center gap-1 rounded-[4px] align-top outline-none transition-colors duration-80',
			// The sorted column reads at full contrast, its icon and label with
			// the arrow, so the sort shows from across the table.
			(sorted || menuOpen) && 'text-foreground',
			// Keyboard focus rings the whole header cell, the area its hover
			// fill covers, not the label alone: the ring is drawn from the cell
			// (the nearest positioned box), clear of the header's bottom line.
			'after:pointer-events-none after:absolute after:inset-x-0 after:top-0 after:bottom-px after:hidden after:border after:border-[color:var(--focus-ring,#6B97FF)] focus-visible:after:block',
			shape.variant === 'pill'
				? 'after:rounded-[20px]'
				: shape.variant === 'sharp'
					? 'after:rounded-[1px]'
					: 'after:rounded-lg',
			className,
		)}
	>
		{@render label()}
		{#if canSort}
			<!-- A 14px cell, empty until the column is sorted, so the label never
			     shifts and the column's width already holds the arrow. The arrow
			     turns over for descending instead of swapping glyphs. -->
			<span aria-hidden="true" class="grid size-3.5 shrink-0 text-foreground">
				<span
					class="col-start-1 row-start-1 flex"
					style={motionStyle(arrowMotion)}
					{@attach motion(arrowMotion)}
				>
					<Arrow size={14} />
				</span>
			</span>
		{/if}
	</button>
{/snippet}

{#if !hasMenu && !canSort}
	<span class={className}>
		<HeaderLabel {icon} {title} />
	</span>
{:else if !hasMenu}
	{@render button()}
{:else}
	{@render button()}
	<!-- The menu opens from the whole header cell: a hidden trigger over
	     it that never takes the pointer, so a press can still start a
	     column drag and only a click opens the menu. -->
	<DropdownMenu
		open={menuOpen}
		onOpenChange={(next: boolean) => {
			menuOpen = next;
			// Focus returns to the header rather than the hidden trigger,
			// unless it already went somewhere (a field, a filter chip).
			if (!next)
				requestAnimationFrame(() => {
					const active = document.activeElement;
					if (!active || active === document.body || active.getAttribute('aria-hidden') === 'true')
						buttonRef?.focus({ preventScroll: true });
				});
		}}
	>
		<DropdownTrigger>
			{#snippet render(props)}
				<button
					{...props}
					type="button"
					tabindex={-1}
					aria-hidden="true"
					class="pointer-events-none absolute inset-0 opacity-0"
				></button>
			{/snippet}
		</DropdownTrigger>
		<!-- 208px whatever the column's width: a menu is as wide as its
		     trigger at least, and this one's trigger is the whole header
		     cell, so a wide column stretched it across the table. -->
		<DropdownContent align="start" sideOffset={2} class="w-52 min-w-0">
			{#each items as item, i (item.label)}
				<MenuItem
					index={i}
					icon={item.icon}
					label={item.label}
					disabled={item.disabled}
					onSelect={item.onSelect}
					shortcut={item.shortcut}
				/>
			{/each}
		</DropdownContent>
	</DropdownMenu>
{/if}
