<!-- Ported from mickadesign/fluid-functionalism registry/base/radio-group.tsx @ 6c7bfa59 (RadioGroup) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// RadioGroup is a vertical list of RadioItem rows sharing one fluid hover
	// scope. The group paints everything that spans rows: one selected background
	// that springs from the old row to the new one, the hover highlight, and one
	// focus ring that springs between rows. Each row is the focusable
	// role="radio" element. Selection takes one of three APIs: `value` +
	// `onValueChange` on the group, `selectedIndex` on the group, or `selected` +
	// `onSelect` per item.
	// ---------------------------------------------------------------------------
	import type { HTMLAttributes } from 'svelte/elements';
	import { RadioGroup as RadioGroupPrimitive } from '@mattpilott/base-ui-svelte/radio-group';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import {
		pointerFocusRedirect,
		setRadioGroupContext,
		type RadioGroupProps,
		type RadioItemEntry,
	} from './radio-group.js';

	let {
		children,
		selectedIndex,
		value,
		onValueChange,
		size,
		class: className,
		ref = $bindable(null),
		...props
	}: RadioGroupProps = $props();

	let containerRef = $state<HTMLDivElement | null>(null);
	// Each child's `value`, in order, so a `value`-controlled group can find
	// the row index its selected background sits on.
	// Svelte: the rows announce themselves as they mount, for upstream's scan of its children,
	// and are put back in order by their `index`, so a row keyed in ahead of the others still
	// lines up with its rect.
	let items = $state.raw<RadioItemEntry[]>([]);
	const childValues = $derived.by(() => {
		const values: (string | undefined)[] = [];
		for (const item of items) values[item.index()] = item.value();
		return values;
	});
	const hover = useFluidHover(() => containerRef);

	let focusedIndex = $state<number | null>(null);
	// -1 when nothing matches, which hides the selected background.
	const resolvedSelectedIndex = $derived(
		value !== undefined
			? childValues.findIndex((childValue) => childValue === value)
			: (selectedIndex ?? -1),
	);
	// Covers all three selection APIs: value, selectedIndex, per-item selected.
	const hasSelection = $derived(
		resolvedSelectedIndex >= 0 || items.some((item) => item.selected() === true),
	);

	const focusRect = $derived(
		focusedIndex !== null ? (hover.itemRects[focusedIndex] ?? null) : null,
	);
	const selectedRect = $derived(
		resolvedSelectedIndex >= 0 ? (hover.itemRects[resolvedSelectedIndex] ?? null) : null,
	);
	const shape = useShape();

	setRadioGroupContext({
		registerItem: (index, element, owner) => hover.registerItem(index, element, owner),
		addItem: (entry) => {
			items = [...items, entry];
			return () => {
				items = items.filter((item) => item !== entry);
			};
		},
		get activeIndex() {
			return hover.activeIndex;
		},
		get selectedIndex() {
			return value !== undefined
				? resolvedSelectedIndex >= 0
					? resolvedSelectedIndex
					: null
				: (selectedIndex ?? null);
		},
		get selectedValue() {
			return value;
		},
		get onValueChange() {
			return value !== undefined ? onValueChange : undefined;
		},
		get hasSelection() {
			return hasSelection;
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
		// Scope to row wrappers only. The hidden radio primitive also
		// carries role="radio", so a bare [role="radio"] selector matches
		// twice per row and arrows land on the invisible control.
		const rows = Array.from(
			containerRef?.querySelectorAll('[data-fluid-hover-index]') ?? [],
		) as HTMLElement[];
		const currentIdx = rows.indexOf(e.target as HTMLElement);
		if (currentIdx === -1) return;

		// In value mode this handler is merged with Base UI RadioGroup's
		// composite onto the same element; suppress the composite's own
		// roving focus (it targets the hidden sr-only radios).
		const preventBaseUI = (e as unknown as { preventBaseUIHandler?: () => void })
			.preventBaseUIHandler;

		// All four arrows move focus AND select, as native radios do, wrapping
		// at both ends; Home/End jump to the first or last row and select it.
		// Selecting goes through the row's click, so it runs the same handler
		// as a pointer press.
		if (['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) {
			e.preventDefault();
			preventBaseUI?.();
			const next = ['ArrowDown', 'ArrowRight'].includes(e.key)
				? (currentIdx + 1) % rows.length
				: (currentIdx - 1 + rows.length) % rows.length;
			rows[next].focus();
			rows[next].click();
		} else if (e.key === 'Home') {
			e.preventDefault();
			preventBaseUI?.();
			rows[0]?.focus();
			rows[0]?.click();
		} else if (e.key === 'End') {
			e.preventDefault();
			preventBaseUI?.();
			rows[rows.length - 1]?.focus();
			rows[rows.length - 1]?.click();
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

<!-- Svelte: in value mode the primitive's props arrive as the snippet's argument and are merged
     under the container's own, which win, as Base UI merges a render element's props; our
     handlers run first. -->
{#snippet content(primitiveProps: Record<string, unknown> = {})}
	{@const { children: _primitiveChildren, ...groupProps } = primitiveProps}
	<!-- select-none keeps rapid clicks on rows from selecting the label text. -->
	<div
		{...mergeProps(groupProps, {
			onmouseenter: hover.handlers.onmouseenter,
			onmousemove: hover.handlers.onmousemove,
			onmouseleave: hover.handlers.onmouseleave,
			onclick: hover.handlers.onclick,
			onfocusin: handleFocusIn,
			onfocusout: handleFocusOut,
			onkeydown: handleKeyDown,
			role: 'radiogroup',
			class: cn('relative flex flex-col gap-0.5 w-72 max-w-full select-none', className),
			...props,
		}) as HTMLAttributes<HTMLDivElement>}
		{@attach attachContainer}
	>
		<!-- Selected background -->
		<!-- One shared background springs (spring.moderate) from the old row to
		     the new one instead of each row fading its own in and out.
		     initial={false} places it without animating on first render. -->
		{#if selectedRect}
			<div
				class={`absolute ${shape.bg} bg-active pointer-events-none`}
				{@attach motion(() =>
					!selectedRect
						? {}
						: {
								initial: false,
								animate: {
									top: selectedRect.top,
									left: selectedRect.left,
									width: selectedRect.width,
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

<!-- If `value` is provided (controlled-by-value mode), always wrap with the
     Base UI RadioGroup primitive — even when `onValueChange` is absent. The
     inner `<RadioPrimitive.Root>` rendered by each RadioItem requires a
     parent RadioGroup context; without it, Base UI crashes on context reads.
     The wrapper just doesn't forward changes when the consumer doesn't ask
     to be notified.
     A size prop pins every row in the group to one ladder step. -->
{#snippet group()}
	{#if value !== undefined}
		<!-- render merges the primitive's props and handlers onto the
		     container itself, so no wrapper div sits between the group and
		     its rows.
		     Svelte: the primitive's `value` is bindable, so its own change is vetoed and `value`
		     stays with the parent, as upstream's controlled primitive leaves it. -->
		<RadioGroupPrimitive
			{value}
			onValueChange={(v, details) => {
				details.cancel();
				onValueChange?.(v as string);
			}}
			render={content}
		/>
	{:else}
		{@render content()}
	{/if}
{/snippet}

{#if size}
	<SizeProvider {size}>{@render group()}</SizeProvider>
{:else}
	{@render group()}
{/if}
