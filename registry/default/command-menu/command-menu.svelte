<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 6c7bfa59 (CommandMenu) -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { SizeVariant } from '#lib/size-context/index.js';
	import type { CommandMenuItemData } from './command-menu.svelte.js';

	export interface CommandMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onselect'> {
		/** The actions. Keep the array stable (state, a module constant, or a
		 *  memo): the highlight resets to the first row when it changes. */
		items: readonly CommandMenuItemData[];
		/** Runs when a row is picked, after the item's own `onSelect`. */
		onSelect?: (item: CommandMenuItemData) => void;
		/** Match an item against the query. Default: every word of the query
		 *  appears in the label, description, or keywords. */
		filter?: (item: CommandMenuItemData, query: string) => boolean;
		/** Controlled query. Svelte: also bindable (`bind:query`). */
		query?: string;
		defaultQuery?: string;
		onQueryChange?: (query: string) => void;
		/** Values listed first, under `suggestionsLabel`, while nothing is typed.
		 *  A suggested row leaves its own group so it is listed once. */
		suggestions?: readonly string[];
		/** @default "Suggestions" */
		suggestionsLabel?: string;
		/** Inside CommandMenuDialog: picking a row closes the dialog.
		 *  @default true */
		closeOnSelect?: boolean;
		/** Pins field and rows to one step of the size ladder (default 36px rows,
		 *  compact 28px). Omitted, both follow the surrounding SizeProvider. */
		size?: SizeVariant;
		children: Snippet;
		ref?: HTMLDivElement | null;
	}
</script>

<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { animate } from 'motion';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, useReducedMotion } from '#lib/motion/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { isDisabledRow } from '#lib/popup/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import {
		defaultCommandMenuFilter,
		sectionRows,
		setCommandMenuContext,
		useCommandMenuDialog,
		type CommandMenuTabsHandle,
	} from './command-menu.svelte.js';

	let {
		items,
		onSelect,
		filter = defaultCommandMenuFilter,
		query: queryProp = $bindable(),
		defaultQuery = '',
		onQueryChange,
		suggestions,
		suggestionsLabel = 'Suggestions',
		closeOnSelect = true,
		size,
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: CommandMenuProps = $props();

	const listId = $props.id();
	let list = $state<HTMLDivElement | null>(null);
	let input = $state<HTMLInputElement | null>(null);
	const dialog = useCommandMenuDialog();
	const tabsRef: { current: CommandMenuTabsHandle | null } = { current: null };
	let tabsMounted = $state(false);

	let internalQuery = $state(untrack(() => defaultQuery));
	const query = $derived(queryProp ?? internalQuery);
	const setQuery = (next: string) => {
		if (queryProp === undefined) internalQuery = next;
		else queryProp = next;
		onQueryChange?.(next);
	};

	const itemsByValue = $derived.by(() => {
		const map = new Map<string, CommandMenuItemData>();
		for (const item of items) map.set(item.value, item);
		return map;
	});

	const sections = $derived.by(() => {
		const visible = query === '' ? items : items.filter((item) => filter(item, query));
		return sectionRows(visible, suggestions, suggestionsLabel, query);
	});
	const rows = $derived(sections.flatMap((s) => s.items));
	// What the rows ARE, not the array's identity: an inline `items` literal
	// re-runs the memos every render, and only a real change may reset the
	// highlight.
	// Joined on a NUL so values with spaces cannot collide.
	const rowsKey = $derived(rows.map((row) => row.value).join('\u0000'));

	// The highlight lives in the fluid hover hook. It is created here, at the
	// root, so the input can drive it; the list hands its element up as the
	// hook's container.
	const hover = useFluidHover(
		() => list,
		() => ({ isItemDisabled: isDisabledRow }),
	);

	// Scrolling is the root's, done the moment a move is decided rather
	// than in an effect on the index: a move to the row already highlighted
	// (Home at the top, ↓ in a one-row list, a query that keeps row 0) must
	// still scroll, and no flag can be left behind for a pointer move to
	// pick up. A keyboard move keeps its row at the CENTER of the viewport
	// (as far as the ends allow) and the viewport travels there on the same
	// fast spring as the highlight, so row and fill move together; a query
	// reset snaps to the top, heading included. Offsets, not rects: the
	// row's offsetParent is the list, whose offsetParent is the scroll
	// area's root that the viewport fills, so their sum is the row's place
	// in the scroll content whatever transform an ancestor carries. Never
	// scrollIntoView, which also scrolls the page.
	const reduceMotion = $derived.by(useReducedMotion());
	let scrollAnimation: { stop: () => void } | null = null;
	const scrollToRow = (index: number, mode: 'center' | 'top') => {
		const listEl = untrack(() => list);
		const viewport = listEl?.closest<HTMLElement>('[data-slot="scroll-area-viewport"]');
		if (!listEl || !viewport) return;
		scrollAnimation?.stop();
		scrollAnimation = null;
		if (mode === 'top' || index === 0) {
			viewport.scrollTop = 0;
			return;
		}
		const row = listEl.querySelector<HTMLElement>(`[data-fluid-hover-index="${index}"]`);
		if (!row) return;
		const rowTop = row.offsetTop + listEl.offsetTop;
		const target = Math.max(
			0,
			Math.min(
				rowTop + row.offsetHeight / 2 - viewport.clientHeight / 2,
				viewport.scrollHeight - viewport.clientHeight,
			),
		);
		if (untrack(() => reduceMotion)) {
			viewport.scrollTop = target;
			return;
		}
		scrollAnimation = animate(viewport.scrollTop, target, {
			...spring.fast,
			onUpdate: (value) => {
				viewport.scrollTop = value;
			},
		});
	};
	onDestroy(() => scrollAnimation?.stop());

	// The first enabled row is highlighted whenever the row set changes, so
	// Enter always has a target and it follows the query as it filters.
	$effect(() => {
		void rowsKey;
		untrack(() => {
			const first = rows.findIndex((row) => !row.disabled);
			hover.setActiveIndex(first === -1 ? null : first);
			scrollToRow(0, 'top');
		});
	});

	const move = (to: 1 | -1 | 'first' | 'last') => {
		const enabled: number[] = [];
		untrack(() => rows).forEach((row, i) => {
			if (!row.disabled) enabled.push(i);
		});
		if (enabled.length === 0) return;
		let next: number;
		if (to === 'first') next = enabled[0];
		else if (to === 'last') next = enabled[enabled.length - 1];
		else {
			const current = untrack(() => hover.activeIndex);
			const pos = current === null ? -1 : enabled.indexOf(current);
			// Wraps at both ends: the list is the whole keyboard space, there
			// is no field to stop at.
			if (pos === -1) next = to === 1 ? enabled[0] : enabled[enabled.length - 1];
			else next = enabled[(pos + to + enabled.length) % enabled.length];
		}
		hover.setActiveIndex(next);
		scrollToRow(next, 'center');
	};

	const select = (item: CommandMenuItemData) => {
		if (item.disabled) return;
		item.onSelect?.();
		onSelect?.(item);
		if (closeOnSelect) dialog?.close();
	};

	setCommandMenuContext({
		get query() {
			return query;
		},
		setQuery,
		get sections() {
			return sections;
		},
		get rows() {
			return rows;
		},
		get itemsByValue() {
			return itemsByValue;
		},
		listId,
		get list() {
			return list;
		},
		setList: (node) => {
			list = node;
		},
		get input() {
			return input;
		},
		setInput: (node) => {
			input = node;
		},
		registerItem: (index, element, owner) => hover.registerItem(index, element, owner),
		setActiveIndex: (value) => hover.setActiveIndex(value),
		listHandlers: {
			onmouseenter: () => hover.handlers.onmouseenter(),
			onmousemove: (e) => hover.handlers.onmousemove(e),
			onmouseleave: () => hover.handlers.onmouseleave(),
			onclick: (e) => hover.handlers.onclick(e),
		},
		get activeIndex() {
			return hover.activeIndex;
		},
		fill: {
			get activeIndex() {
				return hover.activeIndex;
			},
			get itemRects() {
				return hover.itemRects;
			},
			get isMeasured() {
				return hover.isMeasured;
			},
			get session() {
				return hover.session;
			},
		},
		select,
		move,
		tabsRef,
		get tabsMounted() {
			return tabsMounted;
		},
		setTabsMounted: (mounted) => {
			tabsMounted = mounted;
		},
	});

	// The panel follows its rows: the column inside is measured (offsetHeight,
	// transform-immune) and the frame springs to that number on the moderate
	// tier. Never "auto": framer would read the visual size under a scaled
	// ancestor. Reduced motion snaps. max-h inherits down the chain, so a
	// cap on the wrapper (or on this root's className) bounds the column and
	// the list scrolls past it.
	let column = $state<HTMLDivElement | null>(null);
	let height = $state<number | null>(null);
	$effect(() => {
		const el = column;
		if (!el || typeof ResizeObserver === 'undefined') return;
		const update = () => (height = el.offsetHeight);
		update();
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	});
</script>

{#snippet root()}
	<div
		bind:this={ref}
		data-slot="command-menu"
		class={cn('relative w-full max-h-[inherit] overflow-hidden', className)}
		{...props}
	>
		<div
			class="max-h-[inherit] overflow-hidden"
			{@attach motion(() => ({
				initial: false,
				animate: height === null ? {} : { height },
				transition: reduceMotion ? { duration: 0 } : spring.moderate,
			}))}
		>
			<div bind:this={column} class="flex max-h-[inherit] min-h-0 flex-col">
				{@render children()}
			</div>
		</div>
	</div>
{/snippet}

{#if size}
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
