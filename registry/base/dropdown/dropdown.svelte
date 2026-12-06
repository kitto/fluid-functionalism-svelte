<!-- Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ 033f95e7 (Dropdown) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Dropdown (inline panel)
	//
	// An always-rendered panel — no trigger, positioning, or dismissal. Because it
	// sits statically in the page it does NOT claim popup menu semantics: the
	// container is a plain role="group" (pass `aria-label` to name it). The real
	// role="menu" lives on the popup DropdownContent below, which Base UI wires to
	// a trigger. Consumers who hand-roll a trigger around the inline panel get
	// grouping semantics rather than a falsely-announced popup menu.
	// ---------------------------------------------------------------------------
	import { setDropdownContext } from '#lib/components/ui/menu-item/index.js';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import {
		useMergeSplitBlocks,
		useSelectionRuns,
		SelectionBackgrounds,
	} from '#lib/hooks/use-merge-split/index.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { Elevated } from '#lib/elevated/index.js';
	import { isDisabledRow } from '#lib/popup/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import type { DropdownProps } from './dropdown.js';

	let {
		children,
		checkedIndex,
		checkedIndices,
		size,
		class: className,
		ref = $bindable(null),
		...props
	}: DropdownProps = $props();

	const shape = usePopupShape();
	let containerRef = $state<HTMLDivElement | null>(null);
	$effect.pre(() => {
		const node = containerRef;
		ref = node;
		// React clears a forwarded ref on unmount.
		return () => {
			if (ref === node) ref = null;
		};
	});
	const hover = useFluidHover(
		() => containerRef,
		() => ({ isItemDisabled: isDisabledRow }),
	);

	let focusedIndex = $state<number | null>(null);

	const multiple = $derived(checkedIndices != null);
	const checkedRect = $derived(
		!multiple && checkedIndex != null ? hover.itemRects[checkedIndex] : null,
	);
	const focusRect = $derived(focusedIndex !== null ? hover.itemRects[focusedIndex] : null);
	// Multiple: one merged block per contiguous run of checked rows.
	const runs = useSelectionRuns(() => checkedIndices ?? []);
	const blocks = useMergeSplitBlocks(
		runs,
		() => hover.itemRects,
		() => shape.bgRadius,
	);
	setDropdownContext({
		registerItem: hover.registerItem,
		activeStore: hover.activeStore,
		get checkedIndex() {
			return checkedIndex;
		},
		get multiple() {
			return multiple;
		},
		get checkedIndices() {
			return checkedIndices;
		},
	});

	function onFocusIn(e: FocusEvent) {
		const indexAttr = (e.target as HTMLElement)
			.closest('[data-fluid-hover-index]')
			?.getAttribute('data-fluid-hover-index');
		if (indexAttr != null) {
			const idx = Number(indexAttr);
			hover.setActiveIndex(idx);
			focusedIndex = (e.target as HTMLElement).matches(':focus-visible') ? idx : null;
		}
	}

	function onFocusOut(e: FocusEvent) {
		if (containerRef?.contains(e.relatedTarget as Node)) return;
		focusedIndex = null;
		hover.setActiveIndex(null);
	}

	function onKeyDown(e: KeyboardEvent) {
		const items = Array.from(
			containerRef?.querySelectorAll(
				'[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]',
			) ?? [],
		) as HTMLElement[];
		const currentIdx = items.indexOf(e.target as HTMLElement);
		if (currentIdx === -1) return;

		if (['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) {
			e.preventDefault();
			const next = ['ArrowDown', 'ArrowRight'].includes(e.key)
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
</script>

{#snippet panel()}
	<!-- Svelte: focus and blur don't bubble in the DOM (React's onFocus/onBlur
	     do), so the panel listens for focusin and focusout. -->
	<Elevated
		offset={2}
		shadowLevel={3}
		bind:ref={containerRef}
		onmouseenter={hover.handlers.onmouseenter}
		onmousemove={hover.handlers.onmousemove}
		onmouseleave={hover.handlers.onmouseleave}
		onclick={hover.handlers.onclick}
		onfocusin={onFocusIn}
		onfocusout={onFocusOut}
		onkeydown={onKeyDown}
		role="group"
		class={cn(
			`relative flex flex-col gap-0.5 w-72 max-w-full ${shape.container} p-1 select-none`,
			className,
		)}
		{...props}
	>
		<!-- Selected backgrounds — merged runs in multiple mode -->
		{#if multiple}<SelectionBackgrounds blocks={blocks()} />{/if}

		<!-- Selected background -->
		{#if checkedRect}
			<div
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
								transition: { ...spring.moderate, opacity: { duration: 0.08 } },
							},
				)}
				out:presence={{ exit: { opacity: 0, transition: spring.moderate.exit } }}
			></div>
		{/if}

		<!-- Hover background -->
		<FluidHoverHighlight {hover} class={shape.bg} />

		<!-- Focus ring -->
		{#if focusRect}
			<div
				class={`absolute ${shape.focusRing} pointer-events-none z-20 border border-[color:var(--focus-ring,#6B97FF)]`}
				{@attach motion(() =>
					// A leaving overlay keeps its last target.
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
								transition: { ...spring.fast, opacity: { duration: 0.08 } },
							},
				)}
				out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
			></div>
		{/if}

		{@render children?.()}
	</Elevated>
{/snippet}

<!-- A size prop pins every row in the panel to one ladder step. -->
{#if size}
	<SizeProvider {size}>{@render panel()}</SizeProvider>
{:else}
	{@render panel()}
{/if}
