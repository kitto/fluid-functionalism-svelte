<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ 6c7bfa59 (SelectContent) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { Select as SelectPrimitive } from '@mattpilott/base-ui-svelte/select';
	import { cn } from '#lib/utils.js';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useKeyboardNavGate } from '#lib/hooks/use-keyboard-nav-gate.svelte.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { Elevated } from '#lib/elevated/index.js';
	import {
		popupMotionClass,
		popupScrollAreaClass,
		popupViewportClass,
		isDisabledRow,
	} from '#lib/popup/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import SelectCollect from './select-collect.svelte';
	import { setSelectContentContext, useSelectContext, type SelectContentProps } from './select.js';

	let { class: className, children, ref = $bindable(null) }: SelectContentProps = $props();

	const select = useSelectContext();
	const { actionsRef } = select;
	const shape = usePopupShape();
	let containerRef = $state<HTMLDivElement | null>(null);

	const hover = useFluidHover(
		() => containerRef,
		() => ({ isItemDisabled: isDisabledRow }),
	);

	let focusedIndex = $state<number | null>(null);

	// Keyboard focus ring gate: seeded from the trigger's :focus-visible at
	// open, earned by navigation keys inside the popup.
	const { keyboardNavRef, trackKeyboardNav } = useKeyboardNavGate(() => select.open);
	let checkedIndex = $state<number | undefined>(undefined);

	// Release Base UI's deferred unmount once the exit tween has played.
	// onAnimationComplete on the motion.div is the primary signal; this
	// timeout is a fallback for throttled/background tabs where rAF-driven
	// animation callbacks can stall. The popup exits with spring.fast, so the
	// fallback tracks that tier's exit duration plus a safety buffer.
	$effect(() => {
		if (select.open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), exitFallbackMs(spring.fast));
		return () => clearTimeout(id);
	});

	// Fresh rects once per open. Measuring is the hook's job — it owns the
	// one coalesced pass that item registration and container resizes both
	// feed into, and a second pass from elsewhere is what used to land a
	// corrected rect on an already-mounted overlay. The popup keeps its items
	// registered while it sits hidden between opens, so registration alone
	// would never trigger a fresh pass on reopen.
	$effect(() => {
		if (!select.open) return;
		untrack(() => hover.remeasure());
	});

	// Detect the checked row. Deliberately does NOT remeasure on a value
	// change while open: the rows haven't moved, so the published rects stay
	// trustworthy and only checkedIndex switches — which lets the selected
	// marker spring from the old row to the picked one (the selection
	// acknowledgment) instead of unmounting and snapping.
	$effect(() => {
		if (!select.open) return;
		const value = select.value;
		// Double rAF: first waits for React commit, second for layout
		let inner: number | undefined;
		const outer = requestAnimationFrame(() => {
			inner = requestAnimationFrame(() => {
				const container = containerRef;
				if (container) {
					const items = Array.from(
						container.querySelectorAll('[data-fluid-hover-index]'),
					) as HTMLElement[];
					const idx = items.findIndex((el) => el.getAttribute('data-value') === value);
					checkedIndex = idx !== -1 ? idx : undefined;
				}
			});
		});
		return () => {
			cancelAnimationFrame(outer);
			if (inner !== undefined) cancelAnimationFrame(inner);
		};
	});

	// Reset every overlay index as the close begins. checkedIndex otherwise
	// lags one open behind value (picking an item closes the popup before the
	// effect above re-syncs it), and a leftover activeIndex is worse: Base UI
	// keeps the popup mounted through the exit tween, so on reopen the hover
	// pill would still be sitting on the previously active row and spring from
	// there to the row that auto-focus lands on.
	// Svelte: in a pre-effect, before the DOM updates, for upstream's reset during the render
	// that closes it.
	let overlaysOpen = untrack(() => select.open);
	$effect.pre(() => {
		const open = select.open;
		untrack(() => {
			if (overlaysOpen === open) return;
			overlaysOpen = open;
			if (!open) {
				checkedIndex = undefined;
				hover.setActiveIndex(null);
				focusedIndex = null;
			}
		});
	});

	// Overlays read rects only once the hook reports the item set fully
	// measured. Positioning one from an incomplete pass mounts it at the wrong
	// row, and the correcting pass then springs it across the list.
	const checkedRect = $derived(
		hover.isMeasured && checkedIndex != null ? (hover.itemRects[checkedIndex] ?? null) : null,
	);
	const focusRect = $derived(
		hover.isMeasured && focusedIndex !== null ? (hover.itemRects[focusedIndex] ?? null) : null,
	);

	setSelectContentContext({
		registerItem: hover.registerItem,
		activeStore: hover.activeStore,
		get checkedIndex() {
			return checkedIndex;
		},
	});

	const popupHandlers = {
		// Capture phase: the primitive moves focus during its own keydown
		// handling, so the nav flag must be set before then.
		onkeydowncapture: trackKeyboardNav,
		onmouseenter: () => {
			hover.handlers.onmouseenter();
			focusedIndex = null;
		},
		onmousemove: hover.handlers.onmousemove,
		onmouseleave: hover.handlers.onmouseleave,
		onclick: hover.handlers.onclick,
		// Svelte: focusin and focusout, the bubbling events React's onFocus and onBlur stand for.
		onfocusin: (e: FocusEvent) => {
			const indexAttr = (e.target as HTMLElement)
				.closest('[data-fluid-hover-index]')
				?.getAttribute('data-fluid-hover-index');
			if (indexAttr != null) {
				const idx = Number(indexAttr);
				hover.setActiveIndex(idx);
				focusedIndex =
					keyboardNavRef.current && (e.target as HTMLElement).matches(':focus-visible')
						? idx
						: null;
			}
		},
		onfocusout: (e: FocusEvent & { currentTarget: HTMLElement }) => {
			// The popup itself takes focus when the pointer leaves a row; only a
			// departure from the whole popup ends the hover session.
			if (e.currentTarget.contains(e.relatedTarget as Node)) return;
			focusedIndex = null;
			hover.setActiveIndex(null);
		},
	};
</script>

<!-- Svelte: the collecting pass (see SelectCollector in select.ts). -->
<SelectCollect>{@render children()}</SelectCollect>

<SelectPrimitive.Portal>
	<SelectPrimitive.Positioner
		side="bottom"
		align="start"
		sideOffset={6}
		alignItemWithTrigger={false}
		class="z-[var(--z-popover,60)] outline-none"
	>
		<!-- The close held Base UI's unmount (preventUnmountOnClose); release it once
		     the exit spring has finished so the close animation fully plays. -->
		<div
			class={popupMotionClass}
			{@attach motion(() => ({
				initial: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
				animate: select.open
					? { opacity: 1, y: 0, scaleY: 1 }
					: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
				transition: select.open ? spring.fast : spring.fast.exit,
				onAnimationComplete: () => {
					if (!select.open) actionsRef.current?.unmount();
				},
			}))}
		>
			<SelectPrimitive.Popup>
				{#snippet render({ children: _children, ...popupProps })}
					<Elevated
						offset={2}
						shadowLevel={3}
						bind:ref
						{...mergeProps(popupProps, popupHandlers, {
							class: cn(
								// min-w tracks the trigger via the Positioner's --anchor-width
								// var, matching the pre-migration minWidth: triggerRect.width.
								`flex flex-col min-w-[var(--anchor-width)] max-h-[min(300px,var(--available-height))] overflow-hidden ${shape.container} select-none outline-none`,
								className,
							),
						})}
					>
						<!-- The list scrolls inside a ScrollArea; this wrapper is the rows'
						     offsetParent, so the overlays scroll with them. -->
						<ScrollArea
							class={popupScrollAreaClass}
							viewportClassName={cn(popupViewportClass, 'scroll-fade')}
						>
							<div bind:this={containerRef} class="relative flex flex-col gap-0.5 p-1">
								<!-- The three overlays are torn down as the close begins rather
								     than exit-animated, because an overlay still mounted when the
								     popup reopens is one AnimatePresence re-adopts under its old
								     key: `initial` never runs again, so it keeps the position of the
								     row it had before and animates from there to the new one. The
								     popup's own fade covers their disappearance. -->
								<!-- Selected background -->
								<!-- Svelte: transitions are local, so the inner block's exit plays only when
								     the marker goes while the popup stays open, as upstream's AnimatePresence
								     inside `open &&`. -->
								{#if select.open}{#if checkedRect}
										<!-- Position lives in `animate` so an in-session value
									     change springs the marker to the picked row (the
									     selection acknowledgment). Safe against the reopen
									     slide: the `open &&` teardown means no marker
									     survives a close, and a fresh mount with
									     initial={false} renders snapped at these values. -->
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
															transition: {
																...spring.moderate,
																opacity: { duration: 0.08 },
															},
														},
											)}
											out:presence={{ exit: { opacity: 0, transition: spring.moderate.exit } }}
										></div>
									{/if}{/if}

								<!-- Hover background -->
								<FluidHoverHighlight {hover} hidden={!select.open} class={shape.bg} />

								<!-- Focus ring -->
								{#if select.open}{#if focusRect}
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
									{/if}{/if}

								{@render children()}
							</div>
						</ScrollArea>
					</Elevated>
				{/snippet}
			</SelectPrimitive.Popup>
		</div>
	</SelectPrimitive.Positioner>
</SelectPrimitive.Portal>
