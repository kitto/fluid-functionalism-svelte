<!-- Ported from mickadesign/fluid-functionalism registry/base/checkbox-group.tsx @ d26eb157 (CheckboxGroup) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// CheckboxGroup is a vertical list of CheckboxItem rows sharing one fluid
	// hover scope. The group paints everything that spans rows: the checked
	// backgrounds (contiguous checked rows merge into one block), the hover
	// highlight, and one focus ring that springs between rows. Each row is the
	// focusable role="checkbox" element; the primitive inside it is only the
	// square and its check mark. The parent owns state: the group reads the
	// whole checked set, each item its own `checked` and `onToggle`.
	// ---------------------------------------------------------------------------
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import {
		useMergeSplitBlocks,
		useSelectionRuns,
		SelectionBackgrounds,
	} from '#lib/hooks/use-merge-split/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import {
		pointerFocusRedirect,
		setCheckboxGroupContext,
		type CheckboxGroupProps,
	} from './checkbox-group.js';

	let {
		children,
		checkedIndices,
		size,
		class: className,
		ref = $bindable(null),
		...props
	}: CheckboxGroupProps = $props();

	let containerRef = $state<HTMLDivElement | null>(null);

	const hover = useFluidHover(() => containerRef);

	// Contiguous checked rows, each run with a stable ID. The ID keys the
	// background block, so keeping it lets framer grow or shrink the block in
	// place when a neighbour is checked instead of exiting the old block and
	// entering a new one.
	const checkedGroups = useSelectionRuns(() => [...checkedIndices]);

	let focusedIndex = $state<number | null>(null);

	const focusRect = $derived(
		focusedIndex !== null ? (hover.itemRects[focusedIndex] ?? null) : null,
	);
	const shape = useShape();

	// Selected backgrounds, with the merge/split boundary animation when one
	// unchecked row bridges or splits two checked runs.
	// The hook owns that choreography and its timing; the group only supplies
	// the runs, the measured row rects and the corner radius for the shape.
	const blocks = useMergeSplitBlocks(
		checkedGroups,
		() => hover.itemRects,
		() => shape.mergedRadius,
	);

	setCheckboxGroupContext({
		registerItem: (index, element, owner) => hover.registerItem(index, element, owner),
		get activeIndex() {
			return hover.activeIndex;
		},
	});

	// Focus drives the same activeIndex as hover, so the highlight, the
	// border and the label color follow the keyboard too. The focus ring
	// shows for keyboard focus only, never after a click.
	// Svelte: focusin, which bubbles from the rows as React's onFocus does.
	function handleFocusIn(e: FocusEvent) {
		const indexAttr = (e.target as HTMLElement)
			.closest('[data-fluid-hover-index]')
			?.getAttribute('data-fluid-hover-index');
		if (indexAttr != null) {
			const idx = Number(indexAttr);
			hover.setActiveIndex(idx);
			// A row focused by its own mousedown gets no ring, even though
			// the browser reports that focus as :focus-visible.
			focusedIndex =
				!pointerFocusRedirect.current && (e.target as HTMLElement).matches(':focus-visible')
					? idx
					: null;
		}
	}

	function handleFocusOut(e: FocusEvent) {
		// Don't clear hover when focus moves to another item within the group
		if (containerRef?.contains(e.relatedTarget as Node)) return;
		focusedIndex = null;
		hover.setActiveIndex(null);
	}

	function handleKeyDown(e: KeyboardEvent) {
		// Scope to row wrappers only. The inner checkbox primitive also
		// carries role="checkbox", so a bare [role="checkbox"] selector
		// matches twice per row and arrows skip onto the hidden control.
		const items = Array.from(
			containerRef?.querySelectorAll('[data-fluid-hover-index]') ?? [],
		) as HTMLElement[];
		const currentIdx = items.indexOf(e.target as HTMLElement);
		if (currentIdx === -1) return;

		// Up/Down move focus only, wrapping at both ends; Home/End jump to
		// the first and last row. Space or Enter on a row toggles it.
		if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
			e.preventDefault();
			const next =
				e.key === 'ArrowDown'
					? (currentIdx + 1) % items.length
					: (currentIdx - 1 + items.length) % items.length;
			items[next].focus();
		} else if (e.key === 'Home') {
			e.preventDefault();
			items[0]?.focus();
		} else if (e.key === 'End') {
			e.preventDefault();
			items[items.length - 1]?.focus();
		}
	}

	function attachContainer(node: HTMLDivElement) {
		containerRef = node;
		ref = node;
		return () => {
			if (containerRef === node) containerRef = null;
			if (ref === node) ref = null;
		};
	}
</script>

{#snippet group()}
	<!-- select-none keeps rapid clicks on rows from selecting the label text. -->
	<div
		{@attach attachContainer}
		onmouseenter={hover.handlers.onmouseenter}
		onmousemove={hover.handlers.onmousemove}
		onmouseleave={hover.handlers.onmouseleave}
		onclick={hover.handlers.onclick}
		onfocusin={handleFocusIn}
		onfocusout={handleFocusOut}
		onkeydown={handleKeyDown}
		role="group"
		class={cn('relative flex flex-col gap-0.5 w-72 max-w-full select-none', className)}
		{...props}
	>
		<!-- Selected backgrounds (merged for contiguous checked items).
		     A run is normally one block; mid merge/split it is drawn as two
		     abutting halves — see useMergeSplitBlocks. -->
		<SelectionBackgrounds blocks={blocks()} />

		<!-- Hover background -->
		<FluidHoverHighlight {hover} class={shape.bg} />

		<!-- Focus ring -->
		<!-- One shared ring springs between rows on spring.fast. It sits 2px
		     outside the row and shape.focusRing is the row radius + 2px, so
		     the corners stay concentric; z-20 lifts it above the rows. -->
		{#if focusRect}
			<div
				class={`absolute ${shape.focusRing} pointer-events-none z-20 border border-[color:var(--focus-ring,#6B97FF)]`}
				{@attach motion(() =>
					// A leaving ring keeps its last target.
					!focusRect
						? {}
						: {
								initial: false,
								animate: {
									left: focusRect.left - 2,
									top: focusRect.top - 2,
									width: focusRect.width + 4,
									height: focusRect.height + 4,
								},
								transition: {
									...spring.fast,
									opacity: { duration: 0.08 },
								},
							},
				)}
				out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
			></div>
		{/if}

		{@render children()}
	</div>
{/snippet}

<!-- A size prop pins every row in the group to one ladder step. -->
{#if size}
	<SizeProvider {size}>{@render group()}</SizeProvider>
{:else}
	{@render group()}
{/if}
