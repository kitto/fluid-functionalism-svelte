<!-- Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ 6c7bfa59 (ComboboxList) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { Combobox as ComboboxPrimitive } from '@mattpilott/base-ui-svelte/combobox';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useFluidHover, type ItemRect } from '#lib/hooks/use-fluid-hover.svelte.js';
	import {
		SelectionBackgrounds,
		useMergeSplitBlocks,
		useSelectionRuns,
	} from '#lib/hooks/use-merge-split/index.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { popupScrollAreaClass, popupViewportClass, isDisabledRow } from '#lib/popup/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import ComboboxItem from './combobox-item.svelte';
	import ComboboxItemIndex from './combobox-item-index.svelte';
	import {
		CREATE_VALUE,
		isCreateItem,
		setComboboxContentContext,
		useComboboxContext,
		type ComboboxItemData,
		type ComboboxListProps,
	} from './combobox.js';

	let { class: className, children: row, ref = $bindable(null) }: ComboboxListProps = $props();

	const ctx = useComboboxContext();
	const icons = useIcons();
	const PlusIcon = $derived(icons.plus);
	const shape = usePopupShape();
	let containerRef = $state<HTMLDivElement | null>(null);

	const hover = useFluidHover(
		() => containerRef,
		() => ({ isItemDisabled: isDisabledRow }),
	);

	// Checked rows by index — one in single mode, any number in multiple.
	let checkedIndices = $state.raw<number[]>([]);

	// Fresh rects once per open — the popup keeps its rows registered while
	// it sits hidden between opens, so registration alone never triggers a
	// pass on reopen. Filtering re-registers rows, which the hook coalesces
	// into its own measurement.
	$effect(() => {
		if (!ctx.open) return;
		untrack(() => hover.remeasure());
	});

	// Typing re-filters the rows underneath the overlays, and those frames
	// must snap, not glide — an overlay springing to wherever its row LANDED
	// reads as the list smearing on every keystroke. The primitive filters
	// internally, so the query is the reflow signal (picks don't change it,
	// keeping multiple mode's merge/split glide). The flag arms on the
	// query's render and holds until the rects measured from the new row
	// set land — measurement coalesces on a rAF, one render behind.
	// `armedRects` holds the rects of the old row set while armed; the flag
	// clears a frame after rects from the new row set have rendered.
	// Svelte: armed in a pre-effect, before the DOM updates, for upstream's
	// state update during the render that sees the new query.
	let reflowQuery = untrack(() => ctx.inputValue);
	let armedRects = $state.raw<ItemRect[] | null>(null);
	$effect.pre(() => {
		const query = ctx.inputValue;
		untrack(() => {
			if (reflowQuery === query) return;
			reflowQuery = query;
			armedRects = hover.itemRects;
		});
	});
	const reflowSnap = $derived(armedRects !== null);
	const reflowLanded = $derived(armedRects !== null && hover.itemRects !== armedRects);
	$effect(() => {
		if (!reflowLanded) return;
		const armed = untrack(() => armedRects);
		const frame = requestAnimationFrame(() => {
			if (armedRects === armed) armedRects = null;
		});
		return () => cancelAnimationFrame(frame);
	});

	// Detect the checked rows. Their indices shift as the query filters the
	// list, so the typed value is a dependency too.
	$effect(() => {
		if (!ctx.open) return;
		const values = ctx.values;
		void ctx.inputValue;
		// Double rAF: first waits for React commit, second for layout
		let inner: number | undefined;
		const outer = requestAnimationFrame(() => {
			inner = requestAnimationFrame(() => {
				const container = containerRef;
				if (container) {
					const rows = Array.from(
						container.querySelectorAll('[data-fluid-hover-index]'),
					) as HTMLElement[];
					const next: number[] = [];
					rows.forEach((el, i) => {
						if (values.includes(el.getAttribute('data-value') ?? '')) next.push(i);
					});
					checkedIndices = next;
				}
			});
		});
		return () => {
			cancelAnimationFrame(outer);
			if (inner !== undefined) cancelAnimationFrame(inner);
		};
	});

	// A keyboard (or auto) highlight drives the hover background — the only
	// indicator: the row Enter would pick reads like the row the pointer
	// would pick, with no ring.
	// While the pointer is over the list, the pointer owns the background.
	// Crossing the 2px seam between rows, Base UI drops its highlight and
	// autoHighlight puts it straight back on the first row: followed, the
	// fill slid up toward that row and faded, then popped in on the row the
	// pointer reached. Only a real key moves it there.
	let pointerInside = false;
	// A list that closes under the pointer gets no mouseleave.
	$effect(() => {
		if (!ctx.open) pointerInside = false;
	});
	$effect(() => {
		const highlight = ctx.highlight;
		untrack(() => {
			if (pointerInside && (!highlight || highlight.auto)) return;
			// A dropped highlight (the input is the stop again) takes the hover
			// background with it — otherwise it would linger on the last row.
			if (!highlight) hover.setActiveIndex(null);
			else if (highlight.keyboard) hover.setActiveIndex(highlight.index);
		});
	});

	// Reset every overlay index as the close begins (during the render that
	// closes it), so the reopen doesn't spring an overlay from a stale row.
	// Svelte: in a pre-effect, before the DOM updates.
	let overlaysOpen = untrack(() => ctx.open);
	$effect.pre(() => {
		const open = ctx.open;
		untrack(() => {
			if (overlaysOpen === open) return;
			overlaysOpen = open;
			if (!open) {
				checkedIndices = [];
				hover.setActiveIndex(null);
			}
		});
	});

	// Overlays read rects only once the hook reports the row set fully
	// measured — positioning one from an incomplete pass mounts it at the
	// wrong row, and the correcting pass then springs it across the list.
	// Single mode glides ONE marker between rows (a value change springs it
	// to the picked row). Multiple mode paints one block per contiguous run
	// of checked rows — merging and splitting like CheckboxGroup as picks
	// bridge or break a run.
	const checkedRect = $derived(
		hover.isMeasured && !ctx.multiple && checkedIndices.length > 0
			? (hover.itemRects[checkedIndices[0]] ?? null)
			: null,
	);
	const runs = useSelectionRuns(() => (ctx.multiple ? checkedIndices : []));
	const blocks = useMergeSplitBlocks(
		runs,
		() => (hover.isMeasured && ctx.open ? hover.itemRects : []),
		() => shape.bgRadius,
	);

	setComboboxContentContext({
		registerItem: hover.registerItem,
		activeStore: hover.activeStore,
	});

	// No matches keeps the popup at the height the last matches gave it, so
	// ComboboxEmpty sits where the rows were and the popup doesn't jump on
	// each keystroke into and out of an empty query. Watching the rows
	// themselves catches every filter pass; the observer fires before paint.
	$effect(() => {
		const list = containerRef;
		const surface = list?.closest<HTMLElement>('[data-slot="scroll-area"]')?.parentElement;
		if (!list || !surface) return;
		let shownHeight = 0;
		const sync = () => {
			if (list.querySelector('[role="option"]')) {
				surface.style.minHeight = '';
				shownHeight = surface.offsetHeight;
			} else if (shownHeight) {
				surface.style.minHeight = `${shownHeight}px`;
			}
		};
		sync();
		const observer = new MutationObserver(sync);
		observer.observe(list, { childList: true, subtree: true });
		return () => {
			observer.disconnect();
			surface.style.minHeight = '';
		};
	});

	const listHandlers = {
		onmouseenter: () => {
			pointerInside = true;
			hover.handlers.onmouseenter();
		},
		onmousemove: (e: MouseEvent) => {
			pointerInside = true;
			hover.handlers.onmousemove(e);
		},
		onmouseleave: () => {
			pointerInside = false;
			hover.handlers.onmouseleave();
		},
		onclick: hover.handlers.onclick,
	};
</script>

<!-- With no options the list gives up its flex-1, so the free height
     the floor holds goes to ComboboxEmpty's my-auto and centers it. -->
<ScrollArea
	class={cn(popupScrollAreaClass, '[&:not(:has([role=option]))]:flex-none')}
	viewportClassName={cn(popupViewportClass, 'scroll-fade')}
>
	<ComboboxPrimitive.List
		bind:ref={
			() => containerRef,
			(node) => {
				containerRef = node as HTMLDivElement | null;
				ref = node as HTMLDivElement | null;
			}
		}
		{...listHandlers}
		class={cn(
			// The list is the overlays' offsetParent, so rows and overlays
			// scroll together inside the ScrollArea. Padding collapses when
			// the list is empty (ComboboxEmpty takes over).
			'relative flex flex-col gap-0.5 p-1 outline-none data-[empty]:p-0',
			className,
		)}
	>
		<!-- The three overlays are torn down as the close begins rather
		     than exit-animated: an overlay still mounted when the popup
		     reopens is one AnimatePresence re-adopts under its old key and
		     animates from the row it had before. -->
		<!-- Selected background -->
		{#if ctx.open && ctx.multiple}
			<SelectionBackgrounds
				blocks={reflowSnap ? blocks().map((b) => ({ ...b, instant: true })) : blocks()}
			/>
		{/if}
		<!-- Svelte: transitions are local, so the inner block's exit plays only when
		     the marker goes while the popup stays open, as upstream's AnimatePresence
		     inside `open &&`. -->
		{#if ctx.open && !ctx.multiple}{#if checkedRect}
				<div
					aria-hidden="true"
					class={`absolute ${shape.bg} bg-active pointer-events-none`}
					{@attach motion(() =>
						// A leaving overlay keeps its last target.
						!checkedRect
							? {}
							: {
									initial: false,
									animate: {
										top: checkedRect.top,
										left: checkedRect.left,
										width: checkedRect.width,
										height: checkedRect.height,
										opacity: 1,
									},
									transition: reflowSnap
										? { duration: 0 }
										: { ...spring.moderate, opacity: { duration: 0.08 } },
								},
					)}
					out:presence={{ exit: { opacity: 0, transition: spring.moderate.exit } }}
				></div>
			{/if}{/if}

		<!-- Hover background. Snaps (no travel) while a filter reflow is
		     moving the rows underneath. -->
		{#if ctx.open}
			<FluidHoverHighlight {hover} class={shape.bg} transition={reflowSnap ? false : undefined} />
		{/if}

		<!-- The overlays above are plain children, so the rows come from
		     an explicit Collection (a function child on List would have
		     to be its only child). -->
		<ComboboxPrimitive.Collection>
			{#snippet children(item: ComboboxItemData, index: number)}
				<ComboboxItemIndex {index}>
					<!-- The create row is the list's, not the consumer's: it
					     reads the label from the root and picks like any row. -->
					{#if isCreateItem(item)}
						<ComboboxItem value={CREATE_VALUE} icon={PlusIcon}>
							{#if typeof ctx.createRow === 'string'}{ctx.createRow}{:else if ctx.createRow}{@render ctx.createRow()}{/if}
						</ComboboxItem>
					{:else}
						{@render row(item, index)}
					{/if}
				</ComboboxItemIndex>
			{/snippet}
		</ComboboxPrimitive.Collection>
	</ComboboxPrimitive.List>
</ScrollArea>
