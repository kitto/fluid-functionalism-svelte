<!-- Ported from mickadesign/fluid-functionalism registry/base/tooltip.tsx @ d26eb157 (Tooltip) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { Attachment } from 'svelte/attachments';
	import { motionValue, styleEffect } from 'motion';
	import {
		Tooltip as TooltipPrimitive,
		type TooltipRootActions,
	} from '@mattpilott/base-ui-svelte/tooltip';
	import { cn } from '#lib/utils.js';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { motion } from '#lib/motion/index.js';
	import GroupBubble from './group-bubble.svelte';
	import TooltipShortcut from './tooltip-shortcut.svelte';
	import { usePopupExit } from './use-popup-exit.svelte.js';
	import {
		DEFAULT_DELAY,
		GROUP_HOLD_MS,
		bubbleText,
		getSlideOffset,
		useTooltipGroupContext,
		useTooltipGroupStore,
		useTooltipPortalContainer,
		type TooltipProps,
	} from './tooltip.svelte.js';

	let {
		content: label,
		shortcut,
		children,
		side: sideProp = 'top',
		sideOffset = 8,
		delayDuration,
		class: className,
		contentClassName,
		forceOpen,
		hoverable = true,
		onOpenChange: onOpenChangeProp,
		followCursor,
	}: TooltipProps = $props();

	let internalOpen = $state(false);
	const open = $derived(forceOpen !== undefined ? forceOpen : internalOpen);
	const popupExit = usePopupExit<TooltipRootActions>(
		() => open,
		(v) => {
			internalOpen = v;
			onOpenChangeProp?.(v);
		},
	);
	const actionsRef = popupExit.actionsRef;
	// Fallback release for the held unmount: the popup's onAnimationComplete is
	// the primary signal, but rAF-driven animation callbacks can stall in
	// throttled/background tabs. Armed only by a close, so a page of tooltips
	// that never opened holds no timers. In a group the bubble first holds.
	const groupStore = useTooltipGroupStore();
	// A flex row escapes the bubble's text-box trim, so the label takes it
	// again: with a key cap or without, the bubble is the same height.
	const hasShortcut = $derived(!(shortcut == null || shortcut.length === 0));
	// In a group every bubble sits on the side the group is on: the one a
	// neighbor was placed on, flipped or not, over this tooltip's own.
	const side = $derived(groupStore?.side() ?? sideProp);
	// In a group, or asked not to catch the pointer.
	const passThrough = $derived(!!groupStore || !hoverable);
	const exitMs = $derived(exitFallbackMs(spring.fast) + (groupStore ? GROUP_HOLD_MS : 0));
	let opened = untrack(() => open);
	$effect(() => {
		const isOpen = open;
		const ms = exitMs;
		if (isOpen) {
			opened = true;
			return;
		}
		if (!opened) return;
		opened = false;
		const id = setTimeout(() => actionsRef.current?.unmount(), ms);
		return () => clearTimeout(id);
	});
	const shape = useShape();
	const getPortalContainer = useTooltipPortalContainer();
	const portalContainer = $derived(getPortalContainer());
	const hasAmbientProvider = useTooltipGroupContext();

	const slideOffset = $derived(getSlideOffset(side));

	// Cursor-follow offset from the trigger's center, driven as a motion value
	// so per-move updates skip React re-renders.
	const followOffset = motionValue(0);
	// A force-opened follow-cursor tooltip has no cursor to follow — it rests
	// centered on the trigger until a real pointer takes over.
	$effect(() => {
		if (forceOpen && followCursor) followOffset.set(0);
	});
	const handleFollowMove = (event: PointerEvent & { currentTarget: EventTarget | null }) => {
		if (!followCursor) return;
		const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
		followOffset.set(
			followCursor === 'y'
				? event.clientY - (rect.top + rect.height / 2)
				: event.clientX - (rect.left + rect.width / 2),
		);
	};

	// Svelte: Motion's `styleEffect` carries the cursor-follow value that upstream puts in the
	// outer `motion.div`'s style. It leaves its last transform behind when it stops, where
	// motion.div drops a value taken out of its style, so the cleanup clears it.
	const follow: Attachment<HTMLElement> = (node) => {
		if (!followCursor) return;
		const stop = styleEffect(
			node,
			followCursor === 'y' ? { y: followOffset } : { x: followOffset },
		);
		return () => {
			stop();
			node.style.transform = '';
		};
	};
</script>

{#snippet bubbleContent()}
	{#if hasShortcut}
		<span class="flex items-center gap-2">
			<span class="[text-box:trim-both_cap_alphabetic]">
				{#if typeof label === 'string'}{label}{:else}{@render label()}{/if}
			</span>
			<TooltipShortcut children={shortcut!} />
		</span>
	{:else if typeof label === 'string'}
		{label}
	{:else}
		{@render label()}
	{/if}
{/snippet}

{#snippet trigger(props: Record<string, unknown>)}
	{@render children(props)}
{/snippet}

{#snippet tooltip()}
	<!-- A hoverable bubble keeps the triggers in the pointer's path from
	     opening theirs, so in a group it closes with its trigger. -->
	<!-- Svelte: a no-op setter keeps the Root controlled, as in Base UI (PORTING.md, Controlled roots). -->
	<TooltipPrimitive.Root
		bind:open={() => popupExit.rootOpen, () => {}}
		onOpenChange={popupExit.onOpenChange}
		{actionsRef}
		disableHoverablePopup={passThrough ? true : undefined}
	>
		<!-- An explicit delayDuration overrides the ambient provider's delay;
		     left undefined, the trigger inherits it from the provider. -->
		<TooltipPrimitive.Trigger
			render={trigger}
			delay={delayDuration}
			onpointermove={followCursor ? handleFollowMove : undefined}
		/>
		<TooltipPrimitive.Portal container={portalContainer ?? undefined}>
			<TooltipPrimitive.Positioner
				{side}
				{sideOffset}
				class={cn(
					'z-[var(--z-tooltip,70)]',
					passThrough && 'pointer-events-none',
					contentClassName,
				)}
			>
				<TooltipPrimitive.Popup>
					{#snippet render({ children: _children, ...props }, state)}
						{@const exiting = state.transitionStatus === 'ending'}
						<!-- Outer wrapper carries Base UI's popup props plus the
						     cursor-follow motion value; the inner box keeps the
						     enter/exit slide so the two transforms don't fight. -->
						<!-- Svelte: no drag or animation handlers to strip, as motion.div needs upstream. -->
						<div {...props as HTMLAttributes<HTMLDivElement>} {@attach follow}>
							{#if groupStore}
								<GroupBubble
									store={groupStore}
									{open}
									content={bubbleContent}
									{side}
									class={className}
									onExited={() => actionsRef.current?.unmount()}
								/>
							{:else}
								<!-- Both targets name x and y: an exit target without one
								     starts a separate, instant animation back to 0 whose
								     completion would release the unmount below too early. -->
								<div
									class={cn('bg-foreground', bubbleText, shape.bg, className)}
									style:font-variation-settings={fontWeights.normal}
									{@attach motion(() => ({
										initial: { opacity: 0, ...slideOffset },
										animate: exiting
											? { opacity: 0, x: 0, y: 0, ...slideOffset }
											: { opacity: 1, x: 0, y: 0 },
										transition: exiting ? spring.fast.exit : spring.fast,
										onAnimationComplete: () => {
											if (state.transitionStatus === 'ending') actionsRef.current?.unmount();
										},
									}))}
								>
									{@render bubbleContent()}
								</div>
							{/if}
						</div>
					{/snippet}
				</TooltipPrimitive.Popup>
			</TooltipPrimitive.Positioner>
		</TooltipPrimitive.Portal>
	</TooltipPrimitive.Root>
{/snippet}

<!-- Fallback: without an ambient TooltipProvider, give this instance its own
     so a bare <Tooltip> keeps the library's default delay. Grouped skip-delay
     needs the shared app-level TooltipProvider. -->
{#if hasAmbientProvider}
	{@render tooltip()}
{:else}
	<TooltipPrimitive.Provider delay={delayDuration ?? DEFAULT_DELAY}>
		{@render tooltip()}
	</TooltipPrimitive.Provider>
{/if}
