<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 6c7bfa59 (FormatDropdown) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// FormatDropdown
	//
	// Built on Base UI's Menu primitive, which owns trigger wiring, positioning
	// (anchor tracking + collision flipping — the old hand-rolled version computed
	// coordinates once on open and detached from the trigger on scroll),
	// dismissal, roving highlight, and typeahead. Menu.RadioGroup/RadioItem carry
	// the radio semantics. This layer keeps the fluid-hover
	// overlays and the spring open/close animation (Base UI's unmount held back
	// through actionsRef, see usePopupExit, as in Select and Dropdown).
	// ---------------------------------------------------------------------------
	import { untrack } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { Menu } from '@mattpilott/base-ui-svelte/menu';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { useShape, usePopupShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { Elevated } from '#lib/elevated/index.js';
	import { popupMotionClass } from '#lib/popup/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import FormatItem from './format-item.svelte';
	import {
		FORMAT_LABELS,
		FORMATS,
		setFormatMenuContext,
		useColorPickerPortalContainer,
		type ColorFormat,
		type PopupActions,
	} from './color-picker.svelte.js';
	import { usePopupExit } from './use-popup-exit.svelte.js';

	let {
		value,
		onChange,
		open: openProp,
		defaultOpen = false,
	}: {
		value: ColorFormat;
		onChange: (f: ColorFormat) => void;
		open?: boolean;
		defaultOpen?: boolean;
	} = $props();

	const menuShape = usePopupShape();
	let internalOpen = $state(untrack(() => defaultOpen));
	const isControlled = $derived(openProp !== undefined);
	const open = $derived(isControlled ? (openProp as boolean) : internalOpen);
	// Open from the first render, the menu loads with the page, and Base UI
	// focuses a menu as it opens: on mount, and again a frame later (which a
	// background tab holds until it is shown). Until the reader reaches into
	// the menu, that focus goes back where it came from, so the page keeps its
	// keys (arrows, Tab).
	let openWithPageRef = untrack(() => open);
	const releaseFocus = () => {
		openWithPageRef = false;
	};
	let triggerRef = $state<HTMLButtonElement | null>(null);
	const popupExit = usePopupExit<PopupActions>(
		() => open,
		(next) => {
			if (!isControlled) internalOpen = next;
		},
	);
	const { actionsRef } = popupExit;
	const shape = useShape();
	const sizeClasses = useSize();
	const portalContainer = $derived.by(useColorPickerPortalContainer());
	let containerRef = $state<HTMLDivElement | null>(null);
	const icons = useIcons();
	const ChevronDownIcon = $derived(icons['chevron-down']);

	const hover = useFluidHover(() => containerRef);

	// Row that holds keyboard focus (:focus-visible only). It drives the focus
	// ring; the highlight follows activeIndex, which hover and focus both set.
	let focusedIndex = $state<number | null>(null);

	// Release Base UI's deferred unmount once the exit tween has played.
	// onAnimationComplete on the motion.div is the primary signal; this timeout
	// is a fallback for throttled/background tabs where rAF-driven animation
	// callbacks can stall (spring.fast.exit is 60ms — 120ms covers it with
	// margin without holding the portal open perceptibly).
	$effect(() => {
		if (open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), 120);
		return () => clearTimeout(id);
	});

	// The popup keeps its rows registered between opens, so their rects
	// were taken while it was hidden: re-measure once it is open and laid out.
	$effect(() => {
		if (!open) return;
		untrack(() => hover.remeasure());
	});

	const checkedIndex = $derived(FORMATS.indexOf(value));
	const checkedRect = $derived(checkedIndex !== -1 ? hover.itemRects[checkedIndex] : null);
	const focusRect = $derived(focusedIndex !== null ? hover.itemRects[focusedIndex] : null);
	setFormatMenuContext({
		registerItem: hover.registerItem,
		get activeIndex() {
			return hover.activeIndex;
		},
		get checkedIndex() {
			return checkedIndex;
		},
	});

	// The pointer arriving hides the keyboard focus ring. Focus
	// moves the highlight too, but shows the ring only for
	// :focus-visible; blur clears both only once focus leaves the
	// popup, not when it moves between rows.
	// Svelte: focusin and focusout, the bubbling events React's onFocus and onBlur stand for.
	const popupHandlers = {
		onpointerdown: releaseFocus,
		onmouseenter: () => {
			hover.handlers.onmouseenter();
			focusedIndex = null;
		},
		onmousemove: hover.handlers.onmousemove,
		onmouseleave: hover.handlers.onmouseleave,
		onclick: hover.handlers.onclick,
		onfocusin: (e: FocusEvent & { currentTarget: HTMLElement }) => {
			// Arriving from the trigger or a row is the reader's own
			// move. Anything else is Base UI's: hand it back. Base UI
			// keeps the menu open, since focus returns to the element it
			// came from, or to none.
			if (openWithPageRef) {
				const from = e.relatedTarget as HTMLElement | null;
				if (from === triggerRef || e.currentTarget.contains(from)) {
					releaseFocus();
				} else {
					if (from) from.focus({ preventScroll: true });
					else (e.target as HTMLElement).blur();
					return;
				}
			}
			const indexAttr = (e.target as HTMLElement)
				.closest('[data-fluid-hover-index]')
				?.getAttribute('data-fluid-hover-index');
			if (indexAttr != null) {
				const idx = Number(indexAttr);
				hover.setActiveIndex(idx);
				focusedIndex = (e.target as HTMLElement).matches(':focus-visible') ? idx : null;
			}
		},
		onfocusout: (e: FocusEvent) => {
			if (containerRef?.contains(e.relatedTarget as Node)) return;
			focusedIndex = null;
			hover.setActiveIndex(null);
		},
	};
</script>

<!-- Non-modal: the page keeps scrolling and the Positioner tracks the
     anchor, so the popup follows its trigger instead of detaching. -->
<!-- Svelte: a no-op setter keeps the Root controlled, as in Base UI (PORTING.md, Controlled roots). -->
<Menu.Root
	bind:open={() => popupExit.rootOpen, () => {}}
	onOpenChange={(next, details) => {
		releaseFocus();
		popupExit.onOpenChange(next, details);
	}}
	{actionsRef}
	modal={false}
>
	<!-- The trigger holds bg-active and foreground text while open, so it
	     reads as the menu's anchor; the chevron flips 180° over 150ms. -->
	<Menu.Trigger
		bind:ref={triggerRef}
		onpointerdown={releaseFocus}
		class={cn(
			'flex items-center justify-between bg-transparent hover:bg-hover hover:text-foreground transition-colors duration-80 outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] cursor-pointer',
			sizeClasses.gap,
			sizeClasses.control,
			sizeClasses.px,
			sizeClasses.text,
			open ? 'bg-active text-foreground' : 'text-muted-foreground active:bg-active',
			shape.input,
		)}
		style="font-variation-settings: {fontWeights.normal}"
	>
		<span>{FORMAT_LABELS[value]}</span>
		<ChevronDownIcon
			size={14}
			strokeWidth={1.5}
			class={cn('text-muted-foreground transition-transform duration-150', open && 'rotate-180')}
		/>
	</Menu.Trigger>
	<Menu.Portal container={portalContainer ?? undefined}>
		<Menu.Positioner
			side="bottom"
			align="start"
			sideOffset={6}
			class="z-[var(--z-popover,60)] outline-none"
		>
			<!-- The positioner's data-side flips the origin and the 4px enter
			     offset when the menu opens above, as Dropdown's does. -->
			<!-- The close held Base UI's unmount (preventUnmountOnClose); release it once
			     the exit spring has finished so the close animation fully plays. -->
			<div
				class={popupMotionClass}
				{@attach motion(() => ({
					initial: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
					animate: open
						? { opacity: 1, y: 0, scaleY: 1 }
						: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
					transition: open ? spring.fast : spring.fast.exit,
					onAnimationComplete: () => {
						if (!open) actionsRef.current?.unmount();
					},
				}))}
			>
				<!-- Elevated lifts the menu 2 surface levels above the panel it
				     opens from; min-w keeps it at least as wide as the trigger. -->
				<Menu.Popup>
					{#snippet render({ children: _children, ...popupProps })}
						<Elevated
							offset={2}
							shadowLevel={3}
							bind:ref={containerRef}
							{...mergeProps(popupProps, popupHandlers, {
								class: cn(
									`relative flex flex-col gap-0.5 min-w-[var(--anchor-width)] ${menuShape.container} p-1 select-none outline-none`,
								),
							}) as HTMLAttributes<HTMLDivElement>}
						>
							<!-- Selected background: its own layer under the hover
							     highlight, so the checked row stays marked while the
							     pointer is on another row. -->
							{#if checkedRect}
								<div
									class={`absolute ${menuShape.bg} bg-active pointer-events-none`}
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
							{/if}

							<!-- Hover background -->
							<FluidHoverHighlight {hover} class={menuShape.bg} />

							<!-- Focus ring: one 1px border drawn 2px outside the focused
							     row, gliding between rows on spring.fast. -->
							{#if focusRect}
								<div
									class={`absolute ${menuShape.focusRing} pointer-events-none z-20 border border-[color:var(--focus-ring,#6B97FF)]`}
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

							<!-- display: contents keeps items direct flex children of the
							     popup so fluid hover measurement and gap layout still work,
							     while the group provides the radio value context. -->
							<!-- Svelte: a no-op setter keeps the group controlled by `value`. -->
							<Menu.RadioGroup
								bind:value={() => value, () => {}}
								onValueChange={(next) => onChange(next as ColorFormat)}
								class="contents"
							>
								{#each FORMATS as fmt, i (fmt)}
									<FormatItem
										index={i}
										value={fmt}
										label={FORMAT_LABELS[fmt]}
										checked={value === fmt}
									/>
								{/each}
							</Menu.RadioGroup>
						</Elevated>
					{/snippet}
				</Menu.Popup>
			</div>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
