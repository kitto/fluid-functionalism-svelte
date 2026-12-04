<!-- Ported from mickadesign/fluid-functionalism registry/base/accordion.tsx @ 6c7bfa59 (AccordionGroup) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Accordion as AccordionPrimitive } from '@mattpilott/base-ui-svelte/accordion';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { omit } from '#lib/omit.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import {
		setAccordionGroupContext,
		type AccordionGroupProps,
		type ItemRect,
	} from './accordion.js';

	let {
		children,
		highlight = 'item',
		type = 'single',
		size,
		class: className,
		value = $bindable(),
		defaultValue,
		onValueChange,
		ref = $bindable(null),
		...rest
	}: AccordionGroupProps = $props();

	// Svelte: `collapsible` exists on the single variant only, so it is dropped here rather
	// than destructured. Base UI's single mode is always collapsible.
	const htmlProps = $derived(omit(rest as Record<string, unknown>, ['collapsible']));

	let containerRef = $state<HTMLDivElement | null>(null);
	const fullItemElements = new Map<number, HTMLElement>();
	let openItemRects = $state.raw(new Map<number, ItemRect>());

	const hover = useFluidHover(() => containerRef);

	// Svelte: untracked, so an effect that measures (an item registering) does not re-run on
	// what it measured.
	const measureFullItems = () => untrack(measureFullItemsNow);
	const measureFullItemsNow = () => {
		if (!containerRef) return;
		const next = new Map<number, ItemRect>();
		fullItemElements.forEach((el, idx) => {
			next.set(idx, {
				top: el.offsetTop,
				left: el.offsetLeft,
				width: el.offsetWidth,
				height: el.offsetHeight,
			});
		});
		// Skip the state update when nothing moved (mirrors the fluid hover
		// hook's measureItems guard) — this runs per animation frame via
		// onUpdate, and an unconditional set would re-render the group and
		// its overlays even on no-op remeasures.
		const prev = openItemRects;
		let changed = prev.size !== next.size;
		if (!changed) {
			for (const [idx, r] of next) {
				const p = prev.get(idx);
				if (
					!p ||
					p.top !== r.top ||
					p.left !== r.left ||
					p.width !== r.width ||
					p.height !== r.height
				) {
					changed = true;
					break;
				}
			}
		}
		if (!changed) return;
		openItemRects = next;
	};

	const registerFullItem = (index: number, element: HTMLElement | null, owner?: HTMLElement) => {
		if (element) {
			fullItemElements.set(index, element);
		} else if (!owner || fullItemElements.get(index) === owner) {
			fullItemElements.delete(index);
		}
		// Svelte: an item registers in its own effect, which runs after the group's (React runs a
		// child's effects first), so the group's measure below would miss it. Measure here.
		measureFullItems();
	};

	// svelte-ignore state_referenced_locally
	let internalSingleValue = $state<string>(
		type === 'single' ? ((defaultValue as string) ?? '') : '',
	);
	// svelte-ignore state_referenced_locally
	let internalMultipleValue = $state<string[]>(
		type === 'multiple' ? ((defaultValue as string[]) ?? []) : [],
	);

	const openValuesList = $derived.by((): string[] => {
		if (type === 'multiple') return (value as string[] | undefined) ?? internalMultipleValue;
		const v = (value as string | undefined) ?? internalSingleValue;
		return v ? [v] : [];
	});

	// Keyed on the serialized values so the Set (and the group context
	// value below) keeps a stable identity across re-renders where the open
	// values haven't actually changed.
	const openValuesKey = $derived(JSON.stringify(openValuesList));

	const openValues = $derived(new Set(JSON.parse(openValuesKey) as string[]));

	// Svelte: `value` takes the change too, so a parent that binds it gets it; an unbound `value`
	// is overridden locally, as every bindable prop here.
	const handleSingleValueChange = (next: string) => {
		value = next;
		if (onValueChange) (onValueChange as (v: string) => void)(next);
		else internalSingleValue = next;
	};

	const handleMultipleValueChange = (next: string[]) => {
		value = next;
		if (onValueChange) (onValueChange as (v: string[]) => void)(next);
		else internalMultipleValue = next;
	};

	// Svelte: upstream also re-measures on every render with new children; the hook re-measures
	// on registration and resize, and each open item measures itself in (registerFullItem).
	$effect(() => {
		void openValuesKey;
		untrack(() => {
			hover.measureItems();
			measureFullItems();
		});
	});

	let focusedIndex = $state<number | null>(null);

	const focusRect = $derived(focusedIndex !== null ? hover.itemRects[focusedIndex] : null);
	// An open item tints its trigger by default; "item" restores the older
	// block treatment that spans the panel too. The trigger rects are the
	// ones fluid hover already tracks, so this is a choice of source.
	// "trigger" tints the open row only while you're on it: the panel below
	// already says the item is open, so the fill goes back to being a hover
	// affordance rather than a persistent state.
	const expandedRects = $derived(
		highlight === 'item'
			? openItemRects
			: new Map(
					[...openItemRects.keys()].flatMap((idx) => {
						const rect = idx === hover.activeIndex ? hover.itemRects[idx] : null;
						return rect ? ([[idx, rect]] as [number, ItemRect][]) : [];
					}),
				),
	);

	const shape = useShape();

	// Translate FF API → Base UI Accordion API.
	// Base UI always uses `value: string[]` and a `multiple: boolean`. In
	// single mode we wrap the active value in a single-element array. Both
	// keep their identity until the open values change: the group re-renders
	// per mousemove and per frame of a height spring, and a fresh array would
	// hand Base UI a new root context each time, re-rendering every item.
	const baseValue = $derived(JSON.parse(openValuesKey) as string[]);

	const baseOnValueChange = (next: string[]) => {
		if (type === 'multiple') handleMultipleValueChange(next);
		else handleSingleValueChange(next[0] ?? '');
	};

	const remeasure = () => {
		hover.measureItems();
		measureFullItems();
	};

	// Holds nothing that changes per frame or per mousemove: the group
	// re-renders on every fluid-hover move and, while a panel's height
	// springs, on every frame (it re-measures the rows to move its
	// overlays). The hover index reaches triggers through `activeStore`, and
	// the open rects stay here, so items re-render only when what they show
	// changes.
	setAccordionGroupContext({
		registerItem: hover.registerItem,
		registerFullItem,
		activeStore: hover.activeStore,
		grouped: true,
		remeasure,
		get openValues() {
			return openValues;
		},
	});

	function attachContainer(node: HTMLDivElement) {
		containerRef = node;
		ref = node;
		return () => {
			if (containerRef === node) containerRef = null;
			if (ref === node) ref = null;
		};
	}

	const onmousemove = (e: MouseEvent) => {
		const container = containerRef;
		if (container) {
			const cRect = container.getBoundingClientRect();
			const layoutH = container.offsetHeight;
			const visualH = cRect.height;
			const scale = layoutH > 0 ? visualH / layoutH : 1;
			const localY = (e.clientY - cRect.top) / scale + container.scrollTop;
			for (const [idx, full] of openItemRects) {
				const trigger = hover.itemRects[idx];
				if (!trigger) continue;
				const contentTop = trigger.top + trigger.height;
				const contentBottom = full.top + full.height;
				if (localY >= contentTop && localY <= contentBottom) {
					hover.setActiveIndex(null);
					return;
				}
			}
		}
		hover.handlers.onmousemove(e);
	};

	// Svelte: React's bubbling onFocus / onBlur are focusin / focusout.
	const onfocusin = (e: FocusEvent) => {
		const indexAttr = (e.target as HTMLElement)
			.closest('[data-fluid-hover-index]')
			?.getAttribute('data-fluid-hover-index');
		if (indexAttr != null) {
			const idx = Number(indexAttr);
			hover.setActiveIndex(idx);
			focusedIndex = (e.target as HTMLElement).matches(':focus-visible') ? idx : null;
		}
	};

	const onfocusout = (e: FocusEvent) => {
		if (containerRef?.contains(e.relatedTarget as Node)) return;
		focusedIndex = null;
		hover.setActiveIndex(null);
	};
</script>

{#snippet group()}
	<AccordionPrimitive.Root
		value={baseValue}
		onValueChange={baseOnValueChange}
		multiple={type === 'multiple'}
	>
		{#snippet render(rootProps)}
			{@const restRoot = omit(rootProps as HTMLAttributes<HTMLDivElement>, ['style', 'children'])}
			<div
				{...restRoot}
				{@attach attachContainer}
				onmouseenter={hover.handlers.onmouseenter}
				{onmousemove}
				onmouseleave={hover.handlers.onmouseleave}
				{onfocusin}
				{onfocusout}
				class={cn('relative flex flex-col gap-0.5 w-72 max-w-full', className)}
				{...htmlProps as HTMLAttributes<HTMLDivElement>}
			>
				<!-- Expanded item backgrounds -->
				{#each [...expandedRects.entries()] as [idx, rect] (idx)}
					<div
						class={`absolute ${shape.bg} bg-accent/20 dark:bg-accent/12 pointer-events-none`}
						{@attach motion(() => ({
							// Fade in from the item's current rect: with initial={false}
							// a newly-opened item's background would pop in at full
							// opacity mid-layout-shift while the previous item's bg is
							// still fading out — reads as a glitch when switching items
							// (especially under /demo's scaled card). Geometry still
							// snaps (duration 0) so the bg hugs the animating item.
							initial: {
								top: rect.top,
								left: rect.left,
								width: rect.width,
								height: rect.height,
								opacity: 0,
							},
							animate: {
								top: rect.top,
								left: rect.left,
								width: rect.width,
								height: rect.height,
								opacity: 1,
							},
							transition: {
								top: { duration: 0 },
								left: { duration: 0 },
								width: { duration: 0 },
								height: { duration: 0 },
								opacity: { duration: 0.12 },
							},
						}))}
						out:presence={{ exit: { opacity: 0, transition: spring.moderate.exit } }}
					></div>
				{/each}

				<!-- Hover background -->
				<FluidHoverHighlight {hover} class={shape.bg} />

				<!-- Focus ring -->
				{#if focusRect}
					<div
						class={`absolute ${shape.focusRing} pointer-events-none z-20 border border-[color:var(--focus-ring,#6B97FF)]`}
						{@attach motion(() => ({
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
						}))}
						out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
					></div>
				{/if}

				{@render children()}
			</div>
		{/snippet}
	</AccordionPrimitive.Root>
{/snippet}

<!-- A size prop pins every row in the group to one ladder step. -->
{#if size}
	<SizeProvider {size}>{@render group()}</SizeProvider>
{:else}
	{@render group()}
{/if}
