<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (DataTableSearch) -->
<script lang="ts" module>
	import type { Table as TanStackTable } from '@tanstack/table-core';
	import type { SizeVariant } from '#lib/size-context/index.js';

	export interface DataTableSearchProps<TData> {
		table: TanStackTable<TData>;
		/** The column id to search. Omitted, the field searches every column. */
		column?: string;
		placeholder?: string;
		/** Starts as a ghost search button that opens into the field, and
		 *  closes back once the field is empty and loses focus. `false` keeps
		 *  the field open. @default true */
		collapsible?: boolean;
		/** The open field's width, in px. @default 224 */
		width?: number;
		size?: SizeVariant;
		class?: string;
	}
</script>

<script lang="ts" generics="TData">
	import { tick } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { motion, motionStyle, useReducedMotion, type MotionProps } from '#lib/motion/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import type { DataTableExtras, DataTableSearchValue } from './data-table.svelte.js';

	/** A search that narrows the rows as you type, by one column or all. It
	 *  rests as a ghost icon button; a click opens it into the field (its width
	 *  springs open from the button's), and an empty field closes on blur or
	 *  Esc. The magnifying glass stays put through both. */
	let {
		table,
		column,
		placeholder = 'Search…',
		collapsible = true,
		width = 224,
		size,
		class: className,
	}: DataTableSearchProps<TData> = $props();

	const icons = useIcons();
	const SearchIcon = $derived(icons.search);
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const target = $derived(column ? table.getColumn(column) : undefined);
	// The search keeps to the table's global filter, apart from the column
	// filters DataTableFilters sets: on one column it holds { column, query },
	// so a filter chip on that same column stays its own filter.
	const raw = $derived(table.getState().globalFilter as DataTableSearchValue | undefined);
	const value = $derived(typeof raw === 'string' ? raw : (raw?.query ?? ''));
	const label = $derived(placeholder.replace(/…$/, ''));
	let open = $state(false);
	let inputRef = $state<HTMLInputElement | null>(null);
	const reduceMotion = useReducedMotion();
	// A search with text stays open, whatever opened it.
	const expanded = $derived(!collapsible || open || value !== '');
	// Opened from the button: the field takes focus once it's live.
	let focusOnOpen = false;
	$effect(() => {
		if (!expanded || !focusOnOpen) return;
		focusOnOpen = false;
		inputRef?.focus();
	});
	// Closed with Esc: the button takes focus once it's mounted again.
	let focusButton = false;
	let buttonRef = $state<HTMLButtonElement | null>(null);
	$effect(() => {
		if (expanded || !focusButton) return;
		focusButton = false;
		// Svelte: after the button mounts.
		void tick().then(() => buttonRef?.focus());
	});
	// The button's square: the icon sits at its center, open or closed.
	const box = $derived(compact ? 28 : 36);

	const setValue = (next: string) => {
		table.setGlobalFilter(target && next ? { column: target.id, query: next } : next);
		// A search that shrinks the rows starts over on the first page.
		table.setPageIndex(0);
	};
	const widthMotion = (): MotionProps => ({
		initial: false,
		animate: { width: expanded ? width : box },
		transition: reduceMotion() ? { duration: 0 } : spring.moderate,
	});
</script>

<span
	data-slot="data-table-search"
	class={cn('relative block min-w-0 shrink', className)}
	style:max-width="100%"
	style={motionStyle(widthMotion)}
	{@attach motion(widthMotion)}
>
	<!-- Centered in the button's square (16px in 36, 14px in 28). -->
	<SearchIcon
		size={sizeClasses.icon}
		strokeWidth={1.5}
		aria-hidden="true"
		class={cn(
			'pointer-events-none absolute top-1/2 z-[1] -translate-y-1/2 text-muted-foreground',
			compact ? 'left-[7px]' : 'left-2.5',
		)}
	/>
	{#if !expanded}
		<Tooltip content={label}>
			{#snippet children(props)}
				<Button
					{...props}
					variant="ghost"
					size={compact ? 'icon-compact' : 'icon'}
					bind:ref={buttonRef}
					aria-label={label}
					aria-expanded={false}
					class="absolute inset-0"
					onclick={() => {
						focusOnOpen = true;
						open = true;
					}}
				/>
			{/snippet}
		</Tooltip>
	{/if}
	<!-- The text starts after the icon and an 8px gap (6px compact).
	     Ghost, like the toolbar's buttons: no hairline at rest, the hover
	     fill on hover, and the fill held while focused so the field still
	     shows where typing goes. Closed, it's out of sight under the
	     button. -->
	<Input
		bind:ref={inputRef}
		type="search"
		{size}
		{placeholder}
		aria-label={label}
		tabindex={expanded ? undefined : -1}
		aria-hidden={expanded ? undefined : true}
		{value}
		oninput={(e: Event & { currentTarget: HTMLInputElement }) => setValue(e.currentTarget.value)}
		onblur={() => {
			if (collapsible && value === '') open = false;
		}}
		onkeydown={(e: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
			// Esc clears the search and closes it.
			if (e.key === 'Escape' && collapsible) {
				e.preventDefault();
				// One press does one thing: with text to clear (or a field to
				// close) it stops here, and a Dialog around it stays open.
				e.stopPropagation();
				setValue('');
				open = false;
				// Focus goes to the search button once it's back, not to
				// <body> (the field is out of the tab order when closed).
				focusButton = true;
				e.currentTarget.blur();
				return;
			}
			// ↓ steps from the search into the rows.
			if (e.key !== 'ArrowDown' || e.altKey || e.metaKey || e.ctrlKey) return;
			if ((table as TanStackTable<TData> & Partial<DataTableExtras>).focusFirstRow?.())
				e.preventDefault();
		}}
		class={cn(
			compact ? 'pl-[28px]' : 'pl-9',
			'border-transparent focus:border-transparent aria-invalid:focus:border-transparent focus:bg-hover focus:hover:bg-hover',
			!expanded && 'pointer-events-none opacity-0',
		)}
	/>
</span>
