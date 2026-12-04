<!-- Ported from mickadesign/fluid-functionalism registry/default/table.tsx @ 6c7bfa59 (Table) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { SizeProvider, useSize } from '#lib/size-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import type { FluidHoverSource } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import {
		SelectionBackgrounds,
		useMergeSplitBlocks,
		useSelectionRuns,
	} from '#lib/hooks/use-merge-split/index.js';
	import {
		NO_SELECTION,
		TABLE_HIGHLIGHT_EVENT,
		setTableContext,
		type TableProps,
	} from './table.svelte.js';

	let {
		children,
		size,
		selectedIndices = NO_SELECTION,
		snapKey,
		hideHeadHighlight = false,
		heldHeadIndex = null,
		hoverMarker,
		onHighlightFrame,
		selectionMirrors,
		fastSelection = false,
		class: className,
		ref = $bindable(null),
		...props
	}: TableProps = $props();

	let containerRef = $state<HTMLDivElement | null>(null);
	const sizeClasses = useSize(() => size);

	// Rows are lit by hover only (focus is the row's own), so the highlight
	// follows the pointer when the rows scroll under it.
	const hover = useFluidHover(
		() => containerRef,
		() => ({ followScroll: true }),
	);
	// Header cells that act (sort, move) share a second scope: one fill
	// glides along the header row the way the row highlight runs down the
	// body. Only the cell under the pointer lights.
	const headHover = useFluidHover(
		() => containerRef,
		() => ({ axis: 'x' }),
	);

	// The same merged, merge/split-animated selection CheckboxGroup draws.
	const shape = useShape();
	const runs = useSelectionRuns(() => selectedIndices);
	const mergedBlocks = useMergeSplitBlocks(
		runs,
		() => hover.itemRects,
		() => shape.mergedRadius,
	);
	// A new snapKey snaps the fills for the commit it lands in, and the
	// frame after hands them back to their springs.
	// Svelte: the key last handed back, in place of state set during render; the snap is on
	// while the prop differs from it.
	let settledSnapKey = $state(untrack(() => snapKey));
	const snapOn = $derived(snapKey !== settledSnapKey);
	$effect(() => {
		if (!snapOn) return;
		const key = snapKey;
		const id = requestAnimationFrame(() => (settledSnapKey = key));
		return () => cancelAnimationFrame(id);
	});
	// The rows just moved: measure them now, before paint, so the snapped
	// fills land on their new places in the same frame (the observer that
	// usually measures runs a frame later).
	$effect(() => {
		if (snapOn) untrack(() => hover.measureItems());
	});
	const blocks = $derived(
		snapOn
			? mergedBlocks().map((b) => ({
					...b,
					instant: true,
					exitInstant: true,
					enterFrom: undefined,
				}))
			: mergedBlocks(),
	);

	// Keyboard focus owns the highlight until the pointer really moves. A
	// scroll (the rows sliding under a still pointer, as arrow keys bring
	// the next row in) fires mouse moves and leaves at the same spot: those
	// must not snatch the highlight back to whatever row is now underneath.
	let keyboardOwns = false;
	let lastPointer: { x: number; y: number } | null = null;
	const pointerMoved = (e: MouseEvent) => {
		const last = lastPointer;
		lastPointer = { x: e.clientX, y: e.clientY };
		return !last || last.x !== e.clientX || last.y !== e.clientY;
	};
	const fromPointer = (e: MouseEvent) => {
		const moved = pointerMoved(e);
		if (keyboardOwns && !moved) return false;
		keyboardOwns = false;
		return true;
	};

	// A row can ask for the highlight (`TABLE_HIGHLIGHT_EVENT`, bubbling
	// from the row): DataTable does after it moves a row from the keyboard,
	// so the fill, and what it carries, goes with the row to its new place
	// rather than staying where the pointer happens to rest. The keyboard
	// owns the highlight from there, until the pointer moves.
	$effect(() => {
		const container = containerRef;
		if (!container) return;
		const claim = (e: Event) => {
			const index = (e.target as HTMLElement | null)
				?.closest?.('[data-fluid-hover-index]')
				?.getAttribute('data-fluid-hover-index');
			if (index == null) return;
			keyboardOwns = true;
			hover.setActiveIndex(Number(index));
		};
		container.addEventListener(TABLE_HIGHLIGHT_EVENT, claim);
		return () => container.removeEventListener(TABLE_HIGHLIGHT_EVENT, claim);
	});

	// A held arrow key repeats faster than the highlight's spring settles,
	// so while it repeats the highlight snaps row to row and stays on the
	// focused one; a single press, and the pointer, still glide.
	let repeating = $state(false);

	const selectedKey = $derived(selectedIndices.join(','));
	const selected = $derived(new Set(selectedKey ? selectedKey.split(',').map(Number) : []));

	// A selection change switches its rows' rules in the same frame as
	// their fill, which doesn't fade either. Left to the 80ms fade (there
	// for the gliding highlight), selecting every row started a transition
	// per cell border: 1,200 of them for 34 rows, each with its events.
	// An insertion effect, so the mark is on before any layout effect
	// reads layout and commits the new rules without it.
	// Svelte: a pre effect, which runs before the DOM is updated.
	$effect.pre(() => {
		void selectedKey;
		const container = untrack(() => containerRef);
		if (!container) return;
		container.setAttribute('data-snap-rules', '');
		// Two frames: the next frame's callbacks run before that frame's
		// styles are computed, so a mark removed there may never have been
		// seen (nothing between here and then need read layout).
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(() => container.removeAttribute('data-snap-rules'));
		});
		return () => cancelAnimationFrame(frame);
	});

	// A divider hides once the highlight's fill covers it, read from where
	// the fill is this frame rather than where it's headed: hiding on the
	// hover change itself would drop the rule before the fill gets there.
	// Straight to the DOM (no render per frame); reads first, then writes.
	// A rule goes at once as the fill reaches it and fades back in after.
	// Where each row's rule sits, measured once and kept until the rows can
	// have moved (a render, a resize, rows added or removed). Layout
	// offsets, so a row mid-slide (a sort's FLIP) reads where it lands,
	// and a scroll changes nothing. Reading boxes on every frame of
	// the glide forced a layout in the middle of each frame, right after
	// the fill had moved, and the attribute written after it a second one:
	// most of what a sweep down the table cost. With nothing read per
	// frame, the browser lays the frame out once.
	// Svelte: there is no new `children` per render to reset on; the observers below drop the
	// edges when rows come, go or resize (each row is watched, so one whose content rewraps in
	// place counts), and a row moved within its group is a child-list change too.
	let ruleEdges: { tr: HTMLTableRowElement; bottom: number }[] | null = null;
	const ruleState = new WeakMap<HTMLTableRowElement, boolean>();
	$effect(() => {
		const container = containerRef;
		if (!container || typeof ResizeObserver === 'undefined') return;
		const drop = () => {
			ruleEdges = null;
		};
		const sizes = new ResizeObserver(drop);
		const watchSizes = () => {
			sizes.disconnect();
			sizes.observe(container);
			container.querySelectorAll('thead > tr, tbody > tr').forEach((tr) => sizes.observe(tr));
		};
		watchSizes();
		// Rows coming and going (not what the fill carries beside the table).
		const rows = new MutationObserver(() => {
			drop();
			watchSizes();
		});
		container
			.querySelectorAll('thead, tbody')
			.forEach((part) => rows.observe(part, { childList: true }));
		return () => {
			sizes.disconnect();
			rows.disconnect();
		};
	});
	const hideCoveredRules = (box: { y: number; height: number; opacity: number }) => {
		const container = containerRef;
		if (!container) return;
		if (!ruleEdges) {
			let top: number | null = null;
			ruleEdges = Array.from(
				container.querySelectorAll<HTMLTableRowElement>('thead > tr, tbody > tr'),
			).map((tr) => ({
				tr,
				bottom:
					tr.offsetParent === container
						? tr.offsetTop + tr.offsetHeight
						: tr.getBoundingClientRect().bottom - (top ??= container.getBoundingClientRect().top),
			}));
		}
		// A table with no row hover (DataTable's rowHover={false}) draws no
		// fill, so it keeps every rule.
		const shown = box.opacity >= 0.5 && !container.closest('[data-no-row-hover]');
		for (const { tr, bottom } of ruleEdges) {
			const on = shown && bottom >= box.y - 1.5 && bottom <= box.y + box.height + 1.5;
			// Written only when it changes: the attribute restyles the row's cells.
			if (ruleState.get(tr) === on) continue;
			ruleState.set(tr, on);
			tr.toggleAttribute('data-under-highlight', on);
		}
	};

	// The fill's live box each frame: the rules under it hide here, and a
	// caller that draws along with the fill (DataTable's scroll-fade bands)
	// hears it too. Read when called, so a new callback costs the highlight nothing.
	const onHighlightBox = (box: { y: number; height: number; opacity: number }) => {
		hideCoveredRules(box);
		onHighlightFrame?.(box);
	};

	// The cell holding an open popup keeps the fill; else the hovered one.
	const shownHead = $derived(heldHeadIndex ?? headHover.activeIndex);
	const headCell = $derived(
		!hideHeadHighlight && headHover.isMeasured && shownHead !== null
			? headHover.itemRects[shownHead]
			: undefined,
	);
	const headRect = $derived(headCell ? { ...headCell, height: headCell.height - 1 } : null);
	// A header cell in the gliding scope held down, while the pointer is
	// still on it: its fill shows pressed. Slid onto a neighbor before
	// release, the fill follows the hover there unpressed.
	let pressedHead = $state<number | null>(null);
	const headPressed = $derived(pressedHead !== null && pressedHead === headHover.activeIndex);
	const setHeadPressed = (on: boolean) => (pressedHead = on ? headHover.activeIndex : null);
	$effect(() => {
		if (pressedHead === null) return;
		const release = () => (pressedHead = null);
		window.addEventListener('pointerup', release);
		window.addEventListener('pointercancel', release);
		return () => {
			window.removeEventListener('pointerup', release);
			window.removeEventListener('pointercancel', release);
		};
	});

	setTableContext({
		registerItem: hover.registerItem,
		activeStore: hover.activeStore,
		get selected() {
			return selected;
		},
		registerHead: headHover.registerItem,
	});

	// In a snap the rows were just measured, before paint (above),
	// while the hook still counts them unmeasured until its own
	// pass a frame later (rows came or went). Taken at its word,
	// the fill under the pointer left and faded back in: a flicker
	// on the row whose sub-rows were opened or closed.
	const rowHover: FluidHoverSource = {
		get activeIndex() {
			return hover.activeIndex;
		},
		get itemRects() {
			return hover.itemRects;
		},
		get isMeasured() {
			return snapOn || hover.isMeasured;
		},
		get session() {
			return hover.session;
		},
	};

	// Svelte: renders into another element, for createPortal.
	const into = (target: HTMLElement) => (node: HTMLElement) => {
		target.appendChild(node);
		return () => node.remove();
	};
</script>

{#snippet marker()}
	{#if hoverMarker && hover.activeIndex !== null}{@render hoverMarker(hover.activeIndex)}{/if}
{/snippet}

{#snippet table()}
	<!-- A div can't live inside <table>, so the highlight sits in this
	     positioned wrapper behind the table and rows ride above it (z-10). -->
	<!-- svelte-ignore a11y_no_static_element_interactions (pointer and key events from the rows bubble here) -->
	<div
		bind:this={containerRef}
		class="group/table relative"
		onmouseenter={(e) => {
			headHover.handlers.onmouseenter();
			if (fromPointer(e)) hover.handlers.onmouseenter();
		}}
		onmousemove={(e) => {
			headHover.handlers.onmousemove(e);
			if (fromPointer(e)) hover.handlers.onmousemove(e);
		}}
		onmouseleave={(e) => {
			headHover.handlers.onmouseleave();
			if (fromPointer(e)) hover.handlers.onmouseleave();
		}}
		onpointerdown={(e) => {
			if (e.button !== 0) return;
			const th = (e.target as HTMLElement).closest('th[data-head-hover]');
			if (th && containerRef?.contains(th)) setHeadPressed(true);
		}}
		onclick={hover.handlers.onclick}
		onkeydown={(e) => {
			if (e.repeat && !repeating && e.key.startsWith('Arrow')) repeating = true;
		}}
		onkeyup={() => {
			if (repeating) repeating = false;
		}}
		onfocusin={(e) => {
			// Keyboard focus moves the highlight too: a row holding focus (or
			// a control in it) looks hovered, so the fill is its focus mark.
			const target = e.target as HTMLElement;
			if (!target.matches(':focus-visible')) return;
			const index = target
				.closest('[data-fluid-hover-index]')
				?.getAttribute('data-fluid-hover-index');
			if (index == null) return;
			keyboardOwns = true;
			hover.setActiveIndex(Number(index));
		}}
		onfocusout={(e) => {
			const container = containerRef;
			if (!container || container.contains(e.relatedTarget as Node)) return;
			// The pointer keeps the highlight it's over.
			if (!container.matches(':hover')) hover.setActiveIndex(null);
			repeating = false;
		}}
	>
		<!-- Selected backgrounds, merged per contiguous run -->
		<!-- Keyed by the snap, so a block that leaves in a snap goes at
		     once instead of fading from where the rows no longer are. -->
		{#key String(snapKey ?? '')}
			<SelectionBackgrounds {blocks} fast={fastSelection} />
		{/key}
		{#each selectionMirrors ?? [] as el, i (i)}
			{#if el}
				<!-- Svelte: a display:contents wrapper moved into the mirror, for createPortal. -->
				<div class="contents" {@attach into(el)}>
					{#key String(snapKey ?? '')}
						<SelectionBackgrounds {blocks} fast={fastSelection} />
					{/key}
				</div>
			{/if}
		{/each}

		<!-- Hover background, rounded by the shape setting like the
		     selection under it.
		     Named, so a table can tell the rows' fill from the header's
		     (DataTable hides this one while a cell's text is edited). -->
		<FluidHoverHighlight
			hover={rowHover}
			class={cn(shape.bg, 'table-row-highlight')}
			transition={repeating || snapOn ? false : undefined}
			onFrame={onHighlightBox}
			children={hoverMarker ? marker : undefined}
		/>
		<!-- The header's fill stops 1px short of the header's bottom line,
		     and turns --active while its cell is pressed: one surface for
		     hover and press. -->
		<FluidHoverHighlight
			rect={headRect}
			session={headHover.session}
			class={cn(
				shape.bg,
				'transition-[background-color] duration-80',
				(headPressed || heldHeadIndex !== null) && 'bg-active',
			)}
		/>

		<!-- --table-cell-py is the one source for row height: cells pad by
		     it and TableEmpty holds its rows with it.
		     Separate borders, each cell drawing its own divider, so a
		     sticky cell paints over the dividers scrolling under it
		     (collapsed borders paint over every cell). -->
		<table
			bind:this={ref}
			class={cn(
				'w-full border-separate border-spacing-0',
				sizeClasses.variant === 'compact'
					? '[--table-cell-py:5px]'
					: '[--table-cell-py:--spacing(2)]',
				sizeClasses.text,
				className,
			)}
			{...props}
		>
			{@render children()}
		</table>
	</div>
{/snippet}

<!-- A size prop pins every cell to one ladder step (cells read the context). -->
{#if size}
	<SizeProvider {size}>{@render table()}</SizeProvider>
{:else}
	{@render table()}
{/if}
