<!-- Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ 033f95e7 (DropdownContent) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// DropdownContent (popup panel)
	//
	// Portal > Positioner > Popup carrying the exact inline-panel visuals:
	// Elevated surface, fluid-hover overlays, animated selected background,
	// and animated focus ring. Children are wrapped in a Menu.RadioGroup so
	// radio-style MenuItems (boolean `checked`) get correct aria-checked from
	// `checkedIndex`.
	// ---------------------------------------------------------------------------
	import { untrack } from 'svelte';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { Menu } from '@mattpilott/base-ui-svelte/menu';
	import {
		setDropdownContext,
		type MenuItemRenderOptions,
	} from '#lib/components/ui/menu-item/index.js';
	import { cn } from '#lib/utils.js';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import { motion, presence } from '#lib/motion/index.js';
	import { useFluidHover, isOwnEvent } from '#lib/hooks/use-fluid-hover.svelte.js';
	import {
		useMergeSplitBlocks,
		useSelectionRuns,
		SelectionBackgrounds,
	} from '#lib/hooks/use-merge-split/index.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { Elevated } from '#lib/elevated/index.js';
	import {
		popupMotionClass,
		popupScrollAreaClass,
		popupViewportClass,
		isDisabledRow,
	} from '#lib/popup/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import {
		setDropdownSearchHostContext,
		useDropdownSearchHost,
	} from '#lib/components/ui/dropdown-search/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import { useSubmenuHost } from '#lib/components/ui/dropdown-sub/index.js';
	import { useDropdownMenuContext, type DropdownContentProps, type LitBy } from './dropdown.js';

	let {
		class: className,
		children,
		checkedIndex,
		checkedIndices,
		side = 'bottom',
		align = 'start',
		sideOffset = 6,
		alignOffset = 0,
		collisionBoundary,
		collisionPadding,
		ref = $bindable(null),
	}: DropdownContentProps = $props();

	const shape = usePopupShape();
	const menu = useDropdownMenuContext();
	const { actionsRef, sub, openedByHoverRef } = menu;
	let containerRef = $state<HTMLDivElement | null>(null);

	const hover = useFluidHover(
		() => containerRef,
		() => ({ isItemDisabled: isDisabledRow }),
	);

	// Submenus opened from these rows: their trigger stays lit while the
	// pointer crosses to them (see dropdown-sub.tsx).
	const submenus = useSubmenuHost(
		() => containerRef,
		hover,
		() => menu.open,
	);

	// An optional DropdownSearch child: typing on a focused row is
	// redirected into the field. (The field takes focus itself, a frame
	// after the primitive's own open autofocus.)
	const search = useDropdownSearchHost(() => menu.open);
	const { hasSearch, searchTakesFocus, onKeyDownCapture: redirectTypingToSearch } = search;
	setDropdownSearchHostContext(search.host);

	// Open ready to act: focus the first enabled row (a mounted search field
	// takes focus itself instead). A frame after the primitive's own open
	// autofocus, which lands on the popup for pointer opens. Not for a
	// submenu: hovering its trigger must leave focus in the parent, and a
	// keyboard open already lands on its first row.
	$effect(() => {
		// A hover-opened menu is a preview: focus stays where the reader left it.
		if (!menu.open || sub || openedByHoverRef?.current) return;
		let inner: number | undefined;
		const outer = requestAnimationFrame(() => {
			inner = requestAnimationFrame(() => {
				if (hasSearch()) return;
				const container = containerRef;
				if (
					!container ||
					(container.contains(document.activeElement) && document.activeElement !== container)
				)
					return;
				const first = container.querySelector<HTMLElement>(
					'[role="menuitem"]:not([aria-disabled="true"]), [role="menuitemradio"]:not([aria-disabled="true"]), [role="menuitemcheckbox"]:not([aria-disabled="true"])',
				);
				first?.focus();
			});
		});
		return () => {
			cancelAnimationFrame(outer);
			if (inner !== undefined) cancelAnimationFrame(inner);
		};
	});

	// Release Base UI's deferred unmount once the exit tween has played.
	// onAnimationComplete on the motion.div is the primary signal; this
	// timeout is a fallback for throttled/background tabs where rAF-driven
	// animation callbacks can stall. The popup exits with spring.fast, so the
	// fallback tracks that tier's exit duration plus a safety buffer.
	$effect(() => {
		if (menu.open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), exitFallbackMs(spring.fast));
		return () => clearTimeout(id);
	});

	// The popup keeps its rows registered between opens, so their rects
	// were taken while it was hidden: re-measure once it is open and laid out.
	$effect(() => {
		if (!menu.open) return;
		untrack(() => hover.remeasure());
	});

	const multiple = $derived(checkedIndices != null);
	const checkedRect = $derived(
		!multiple && checkedIndex != null ? hover.itemRects[checkedIndex] : null,
	);
	// What lit the highlight: the open itself (its first-row focus), the
	// pointer, or the keyboard. The handlers read it as a ref: a key press
	// updates it before the focus it moves arrives, in the same event.
	// Each open starts over as "open".
	let litBy: LitBy = 'open';
	$effect(() => {
		if (menu.open) litBy = 'open';
	});
	const markLitBy = (by: LitBy) => {
		litBy = by;
	};
	// Multiple: one merged block per contiguous run of checked rows.
	const runs = useSelectionRuns(() => checkedIndices ?? []);
	const blocks = useMergeSplitBlocks(
		runs,
		() => (menu.open ? hover.itemRects : []),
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
		inMenu: true,
		renderMenuItem,
		onSubmenuOpenChange: submenus.onSubmenuOpenChange,
	});

	// The handlers below skip events from an open submenu: it
	// renders through a portal, so its events bubble here
	// through React, and focus on a submenu row would light the
	// parent row with the same index. The gap click already
	// ignores them in the hook.
	// Svelte: DOM events from a portalled submenu never bubble here, so the
	// checks are kept for parity only.
	const popupHandlers = {
		onkeydowncapture: (e: KeyboardEvent) => {
			if (!isOwnEvent(e)) return;
			markLitBy('keyboard');
			redirectTypingToSearch(e);
		},
		onmouseenter: (e: MouseEvent) => {
			if (!isOwnEvent(e)) return;
			markLitBy('pointer');
			submenus.onMouseEnter();
		},
		onmousemove: (e: MouseEvent) => {
			if (!isOwnEvent(e)) return;
			markLitBy('pointer');
			submenus.onMouseMove(e);
		},
		onclick: hover.handlers.onclick,
		onmouseleave: (e: MouseEvent) => {
			if (!isOwnEvent(e)) return;
			submenus.onMouseLeave();
		},
		// Svelte: focusin and focusout, the bubbling events React's onFocus and
		// onBlur stand for.
		onfocusin: (e: FocusEvent & { currentTarget: HTMLElement }) => {
			if (!isOwnEvent(e)) return;
			// A hover-opened menu is a preview, but Base UI's popup
			// focuses itself on open (no prop turns that off). Focus
			// arriving from outside the popup goes back where it came
			// from, or nowhere; Base UI keeps the menu open either way.
			if (openedByHoverRef?.current) {
				const from = e.relatedTarget as HTMLElement | null;
				if (!from || !e.currentTarget.contains(from)) {
					if (from) from.focus({ preventScroll: true });
					else (e.target as HTMLElement).blur();
					return;
				}
			}
			const indexAttr = (e.target as HTMLElement)
				.closest('[data-fluid-hover-index]')
				?.getAttribute('data-fluid-hover-index');
			// Keyboard navigation moves the hover background only — no
			// ring: in a menu the highlighted row is the focus indicator.
			if (indexAttr != null) {
				// With an autofocusing search field, the primitive's open
				// autofocus lands on the first row a frame before the
				// field takes over: that row stays unlit.
				if (litBy === 'open' && searchTakesFocus()) return;
				hover.setActiveIndex(Number(indexAttr));
			} else if (e.target !== e.currentTarget) {
				// Focus moved to a non-row inside the popup, such as the
				// search field: no row is highlighted any more. The field
				// is a stop like a row, it just draws no background. The
				// popup focusing itself (pointer leaving a row) doesn't
				// count.
				hover.setActiveIndex(null);
			}
		},
		onfocusout: (e: FocusEvent & { currentTarget: HTMLElement }) => {
			if (!isOwnEvent(e)) return;
			// The popup itself takes focus when the pointer leaves a row; only a
			// departure from the whole popup ends the hover session.
			if (e.currentTarget.contains(e.relatedTarget as Node)) return;
			// Focus moving into an open submenu keeps its trigger lit.
			if (submenus.holding()) return;
			hover.setActiveIndex(null);
		},
	};
</script>

<!-- Inside the popup, Base UI's Menu.Item / Menu.RadioItem own the role,
     aria-checked, tabIndex, roving highlight, typeahead, and Enter/Space/
     click activation. The row's handler goes on the primitive as onClick:
     Enter/Space call that prop directly and dispatch no DOM click, so an
     onClick on the render div would only hear the mouse. The render div
     carries the Fluid Functionalism visuals and the fluid-hover registration. -->
{#snippet renderMenuItem({
	radio,
	checkbox,
	checked,
	value,
	disabled,
	label,
	closeOnClick,
	onActivate,
	element,
	children: rowContent,
}: MenuItemRenderOptions)}
	{#if checkbox}
		<!-- onActivate toggles the consumer state; the primitive only owns
		     the role, aria-checked, and keyboard activation. -->
		<Menu.CheckboxItem
			checked={!!checked}
			{disabled}
			{label}
			{closeOnClick}
			onclick={onActivate}
			render={element}
		>
			{@render rowContent()}
		</Menu.CheckboxItem>
	{:else if radio}
		<Menu.RadioItem {value} {disabled} {label} {closeOnClick} onclick={onActivate} render={element}>
			{@render rowContent()}
		</Menu.RadioItem>
	{:else}
		<Menu.Item {disabled} {label} {closeOnClick} onclick={onActivate} render={element}>
			{@render rowContent()}
		</Menu.Item>
	{/if}
{/snippet}

<Menu.Portal>
	<Menu.Positioner
		{side}
		{align}
		{sideOffset}
		{alignOffset}
		collisionBoundary={collisionBoundary ?? undefined}
		{collisionPadding}
		class="z-[var(--z-popover,60)] outline-none"
	>
		<!-- The close held Base UI's unmount (preventUnmountOnClose); release it once
		     the exit spring has finished so the close animation fully plays. -->
		<div
			class={popupMotionClass}
			{@attach motion(() => ({
				initial: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
				animate: menu.open
					? { opacity: 1, y: 0, scaleY: 1 }
					: { opacity: 0, y: 'var(--popup-enter-y)', scaleY: 0.96 },
				transition: menu.open ? spring.fast : spring.fast.exit,
				onAnimationComplete: () => {
					if (!menu.open) actionsRef.current?.unmount();
				},
			}))}
		>
			<Menu.Popup>
				{#snippet render({ children: _children, ...popupProps })}
					<Elevated
						offset={2}
						shadowLevel={3}
						bind:ref
						{...mergeProps(popupProps, popupHandlers, {
							class: cn(
								// min-w tracks the trigger via the Positioner's
								// --anchor-width var. A submenu's anchor is a row, so it
								// keeps its own narrower width instead.
								`flex flex-col ${sub ? 'w-56' : 'w-72 min-w-[var(--anchor-width)]'} max-w-full max-h-[min(480px,var(--available-height))] overflow-hidden ${shape.container} select-none outline-none`,
								className,
							),
						})}
					>
						<!-- The list scrolls inside a ScrollArea; this wrapper is the rows'
						     offsetParent, so the overlays scroll with them. -->
						<ScrollArea
							class={popupScrollAreaClass}
							viewportClassName={cn(popupViewportClass, !search.searchMounted && 'scroll-fade')}
						>
							<div bind:this={containerRef} class="relative flex flex-col gap-0.5 p-1">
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

								<!-- display: contents keeps items direct flex children of the
								     wrapper so fluid hover measurement and gap layout still work,
								     while the group provides the radio value context. -->
								<Menu.RadioGroup value={checkedIndex ?? null} class="contents">
									{@render children?.()}
								</Menu.RadioGroup>
							</div>
						</ScrollArea>
					</Elevated>
				{/snippet}
			</Menu.Popup>
		</div>
	</Menu.Positioner>
</Menu.Portal>
