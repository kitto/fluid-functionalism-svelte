<!-- Ported from mickadesign/fluid-functionalism registry/base/tabs.tsx @ d26eb157 (Tabs) -->
<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { Tabs as TabsPrimitive } from '@mattpilott/base-ui-svelte/tabs';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, presenceList } from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { setTabsContext, type TabsProps } from './tabs.js';

	let {
		children,
		selectedIndex,
		onSelect,
		idPrefix,
		activeLabel = false,
		size,
		class: className,
		ref = $bindable(null),
		...props
	}: TabsProps = $props();

	let containerRef = $state<HTMLDivElement | null>(null);
	// Whether the pointer is over the list, for blur, which reads it at
	// the moment it runs.
	let isMouseInside = false;
	const shape = useShape();

	const hover = useFluidHover(
		() => containerRef,
		() => ({ axis: 'x' }),
	);

	// Each tab button is watched for resize (a label expanding or
	// collapsing in activeLabel mode) by one observer that lives as long as
	// the tabs do: tabs join and leave it as they mount and unmount. Keyed
	// on `children` instead, it was torn down and rebuilt, and every tab
	// measured again, on every render of whatever holds the tabs.
	const tabElements = new Map<number, HTMLElement>();
	let tabObserver: ResizeObserver | null = null;
	function registerTab(index: number, element: HTMLElement | null, owner?: HTMLElement | null) {
		// Svelte: an unregister names the element it registered. When keyed tabs swap indices, one
		// tab can take a slot before the other's cleanup releases it, and that cleanup must leave
		// the new holder alone. React runs every cleanup before any new effect, so upstream has
		// no need for this. The hover hook gets the unregister either way: it keeps its own slots and
		// lets go of an owner that holds none.
		hover.registerItem(index, element, owner ?? undefined);
		if (element === null && owner && tabElements.get(index) !== owner) {
			if (![...tabElements.values()].includes(owner)) tabObserver?.unobserve(owner);
			return;
		}
		if (tabObserver === null && typeof ResizeObserver !== 'undefined')
			tabObserver = new ResizeObserver(() => hover.measureItems());
		const previous = tabElements.get(index);
		if (previous && previous !== element) tabObserver?.unobserve(previous);
		if (element) {
			tabElements.set(index, element);
			tabObserver?.observe(element);
		} else {
			tabElements.delete(index);
		}
	}
	onDestroy(() => tabObserver?.disconnect());
	// Svelte: upstream measures again when the children count changes. Tabs join and leave
	// through registerTab, and registration already runs the hook's measurement pass.

	// Wrap handlers to track isMouseInside
	function handleMouseMove(e: MouseEvent) {
		isMouseInside = true;
		hover.handlers.onmousemove(e);
	}

	function handleMouseLeave() {
		isMouseInside = false;
		hover.handlers.onmouseleave();
	}

	let focusedIndex = $state<number | null>(null);

	const hoveredIndex = $derived(hover.activeIndex);
	const selectedRect = $derived(hover.itemRects[selectedIndex]);
	const hoverRect = $derived(hoveredIndex !== null ? hover.itemRects[hoveredIndex] : null);
	const focusRect = $derived(focusedIndex !== null ? hover.itemRects[focusedIndex] : null);
	const isHoveringSelected = $derived(hoveredIndex === selectedIndex);
	// The hover pill never travels out of, or across, the selected tab: a
	// hover that starts from nothing or from the selected tab, or that
	// lands on the far side of it (a fast pointer can skip the selected tab
	// without ever hovering it), gets a new pill, which fades in on the tab
	// under the pointer. Between two unselected tabs on the same side the
	// same pill glides.
	// Svelte: upstream sets state during render; here the count steps as the hovered index is read.
	let lastHovered: number | null = untrack(() => hoveredIndex);
	let run = 0;
	const hoverRun = $derived.by(() => {
		const current = hoveredIndex;
		const selected = selectedIndex;
		if (lastHovered !== current) {
			const crossesSelected =
				lastHovered !== null &&
				current !== null &&
				Math.min(lastHovered, current) < selected &&
				selected < Math.max(lastHovered, current);
			if (lastHovered === null || lastHovered === selected || crossesSelected) run += 1;
			lastHovered = current;
		}
		return run;
	});

	// Svelte: read the run on every pass, so a hover that ends (null) is recorded even while no
	// pill shows; upstream's render sees each hovered index the same way.
	const hoverPills = presenceList(() => {
		const key = hoverRun;
		return hoverRect && !isHoveringSelected ? key : null;
	});
	const focusRings = presenceList(() => (focusRect ? 0 : null));

	setTabsContext({
		registerTab,
		get hoveredIndex() {
			return hoveredIndex;
		},
		get selectedIndex() {
			return selectedIndex;
		},
		get idPrefix() {
			return idPrefix;
		},
		get activeLabel() {
			return activeLabel;
		},
	});

	function onfocusin(e: FocusEvent) {
		const target = e.target as HTMLElement;
		const indexAttr = target
			.closest('[data-fluid-hover-index]')
			?.getAttribute('data-fluid-hover-index');
		if (indexAttr != null) {
			const idx = Number(indexAttr);
			hover.setActiveIndex(idx);
			focusedIndex = target.matches(':focus-visible') ? idx : null;
		}
	}

	function onfocusout(e: FocusEvent) {
		if (containerRef?.contains(e.relatedTarget as Node)) return;
		focusedIndex = null;
		if (isMouseInside) return;
		hover.setActiveIndex(null);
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

{#snippet root()}
	<!-- Root is merged into List via `render` so a single <div> is emitted,
	     matching the previous DOM structure. Base UI owns role="tablist",
	     roving tabindex, and Arrow/Home/End keyboard navigation.
	     `activateOnFocus={false}` keeps manual activation: arrows move
	     focus, Enter/Space selects. -->
	<TabsPrimitive.Root
		value={selectedIndex}
		onValueChange={(value) => {
			if (typeof value === 'number') onSelect(value);
		}}
	>
		{#snippet render({ children: _children, ...rootProps })}
			<TabsPrimitive.List
				{...rootProps}
				activateOnFocus={false}
				{@attach attachContainer}
				onmousemove={handleMouseMove}
				onmouseleave={handleMouseLeave}
				{onfocusin}
				{onfocusout}
				class={cn(
					// -mx-1 px-1 / -my-1 py-1 give the 2px-outset focus ring room
					// to draw without being clipped by overflow-x-auto. The
					// max-width allows for the negative margins: fit-content
					// parents size against the margin box (8px narrower than the
					// border box), so a plain max-w-full would clamp the list 8px
					// too small and clip the first/last tab's ring.
					'relative flex items-center gap-0.5 select-none overflow-x-auto max-w-[calc(100%_+_8px)] scrollbar-hide -mx-1 px-1 -my-1 py-1',
					className,
				)}
				{...props}
			>
				<!-- Selected pill -->
				{#if selectedRect}
					<div
						class={cn('absolute bg-active pointer-events-none', shape.bg)}
						{@attach motion(() =>
							// A leaving pill keeps its last target.
							!selectedRect
								? {}
								: {
										initial: false,
										animate: {
											left: selectedRect.left,
											width: selectedRect.width,
											top: selectedRect.top,
											height: selectedRect.height,
											opacity: 1,
										},
										transition: {
											...spring.moderate,
											opacity: { duration: 0.08 },
										},
									},
						)}
					></div>
				{/if}

				<!-- Hover pill -->
				{#each hoverPills.entries as entry (entry.key)}
					<div
						class={cn('absolute bg-active pointer-events-none', shape.bg)}
						{@attach motion(() =>
							entry.present && hoverRect
								? {
										initial: {
											left: hoverRect.left,
											width: hoverRect.width,
											top: hoverRect.top,
											height: hoverRect.height,
											opacity: 0,
										},
										animate: {
											left: hoverRect.left,
											width: hoverRect.width,
											top: hoverRect.top,
											height: hoverRect.height,
											opacity: 0.4,
										},
										transition: {
											...spring.fast,
											opacity: { duration: 0.08 },
										},
									}
								: {
										animate: { opacity: 0, transition: spring.fast.exit },
										onAnimationComplete: () => hoverPills.done(entry.key),
									},
						)}
					></div>
				{/each}

				<!-- Focus ring -->
				{#each focusRings.entries as entry (entry.key)}
					<div
						class={cn(
							'absolute pointer-events-none z-20 border border-[color:var(--focus-ring,#6B97FF)]',
							shape.focusRing,
						)}
						{@attach motion(() =>
							entry.present && focusRect
								? {
										initial: false,
										// Svelte: motion/react animates a value only an interrupted
										// exit set (opacity) back to its base on re-entry; the adapter
										// keeps it, so the target names it.
										animate: {
											left: focusRect.left - 2,
											top: focusRect.top - 2,
											width: focusRect.width + 4,
											height: focusRect.height + 4,
											opacity: 1,
										},
										transition: {
											...spring.fast,
											opacity: { duration: 0.08 },
										},
									}
								: {
										animate: { opacity: 0, transition: spring.fast.exit },
										onAnimationComplete: () => focusRings.done(entry.key),
									},
						)}
					></div>
				{/each}

				{@render children()}
			</TabsPrimitive.List>
		{/snippet}
	</TabsPrimitive.Root>
{/snippet}

<!-- A size prop pins every tab to one ladder step. -->
{#if size}
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
