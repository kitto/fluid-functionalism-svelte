<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 6c7bfa59 (ColorPickerPopover) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// ColorPickerPopover (trigger button + popover panel)
	//
	// Built on Base UI's Popover primitive, which owns positioning (anchor
	// tracking + collision flipping — the old version placed the panel at a
	// captured rect and could overflow the viewport bottom), dismissal (outside
	// press, focus-out, Escape only while focus is relevant), and focus
	// management (focus moves into the panel on open and restores to the trigger
	// on close). The spring open/close animation stays via the held unmount
	// (usePopupExit, released through actionsRef); the previous conditional
	// portal unmounted the AnimatePresence container itself, so the exit
	// animation never played.
	// ---------------------------------------------------------------------------
	import { untrack } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { mergeProps } from '@mattpilott/base-ui-svelte';
	import { Popover } from '@mattpilott/base-ui-svelte/popover';
	import { cn } from '#lib/utils.js';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { motion } from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider, useSize } from '#lib/size-context/index.js';
	import { useSurface, SurfaceProvider } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { PopupShield, popupMotionClass } from '#lib/popup/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import ColorPicker from './color-picker.svelte';
	import ColorPickerPortalContainer from './color-picker-portal-container.svelte';
	import ColorTile from './color-tile.svelte';
	import {
		parseColor,
		rgbToHexStr,
		type ColorPickerPopoverProps,
		type ParsedColor,
		type PopupActions,
	} from './color-picker.svelte.js';
	import { usePopupExit } from './use-popup-exit.svelte.js';

	let {
		triggerLabel,
		triggerLabelPosition = 'left',
		triggerShowValue = true,
		triggerShowRemove = false,
		onTriggerRemove,
		triggerClassName,
		open: openProp = $bindable(),
		defaultOpen = false,
		onOpenChange,
		size,
		value = $bindable(),
		ref = $bindable(null),
		...pickerProps
	}: ColorPickerPopoverProps = $props();

	const isOpenControlled = $derived(openProp !== undefined);
	let internalOpen = $state(untrack(() => defaultOpen));
	const open = $derived(isOpenControlled ? (openProp as boolean) : internalOpen);
	let panelEl = $state<HTMLDivElement | null>(null);
	const shape = useShape();
	// Resolved with the override directly: this component's own hooks run
	// outside the SizeProvider it renders, so the trigger can't read the pin
	// from context. The portalled panel inherits it from the provider below
	// (Svelte context crosses portals).
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const substrate = $derived.by(useSurface());
	// The floating panel sits two surface levels above where it opens
	// (capped at 8, the top of the ladder), with a level-3 shadow.
	const level = $derived(Math.min(substrate + 2, 8));

	// Svelte: a bound `open` follows the change; an unbound one is overridden locally.
	const handleOpenChange = (next: boolean) => {
		if (!isOpenControlled) internalOpen = next;
		else openProp = next;
		onOpenChange?.(next);
	};
	const popupExit = usePopupExit<PopupActions>(() => open, handleOpenChange);
	const { actionsRef } = popupExit;

	// The popover owns the value (unless controlled) because the trigger
	// shows it too. The panel inside is always controlled with currentValue;
	// when that is its own emitted string coming back, lastEmitted skips
	// the re-parse.
	const isControlled = $derived(value !== undefined);
	// A starting color for the picker, not the accent.
	let internalValue = $state(untrack(() => value ?? pickerProps.defaultValue ?? '#6B97FF'));
	const currentValue = $derived(isControlled ? (value as string) : internalValue);

	// Svelte: a bound `value` follows the change; an unbound one is overridden locally.
	const handleValueChange = (v: string, parsed: ParsedColor) => {
		if (!isControlled) internalValue = v;
		else value = v;
		pickerProps.onValueChange?.(v, parsed);
	};

	// Release Base UI's deferred unmount once the exit tween has played.
	// onAnimationComplete on the motion.div is the primary signal; this
	// timeout is a fallback for throttled/background tabs where rAF-driven
	// animation callbacks can stall.
	$effect(() => {
		if (open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), exitFallbackMs(spring.fast));
		return () => clearTimeout(id);
	});

	const icons = useIcons();
	const XIcon = $derived(icons.x);
	const parsed = $derived(parseColor(currentValue));
	// The tile keeps alpha (over the checker); the text label drops it and
	// shows 6-digit uppercase hex whatever the selected format.
	const swatchColor = $derived(
		parsed ? rgbToHexStr(parsed.r, parsed.g, parsed.b, parsed.a) : currentValue,
	);
	const valueLabel = $derived(
		parsed
			? rgbToHexStr(parsed.r, parsed.g, parsed.b, 1).replace(/^#/, '').toUpperCase()
			: currentValue,
	);

	// With the remove button the trigger becomes a field of two segments, as
	// in DatePicker: the border moves to a wrapper, and one fluid hover glides
	// between the open segment and the X. Segments sit 2px inside the field
	// (plus its 1px border), so their corners nest 3px inside its radius.
	let fieldRef = $state<HTMLDivElement | null>(null);
	const segmentHover = useFluidHover(
		() => fieldRef,
		() => ({ axis: 'x', gapClick: false }),
	);
	const { registerItem: registerSegment } = segmentHover;
	// Svelte: attachments register the segments (React: callback refs).
	const triggerSegmentRef = (el: HTMLElement) => {
		registerSegment(0, el);
		return () => registerSegment(0, null, el);
	};
	const removeSegmentRef = (el: HTMLElement) => {
		registerSegment(1, el);
		return () => registerSegment(1, null, el);
	};
	const innerRadius = $derived(
		{
			rounded: 'rounded-[5px]',
			pill: 'rounded-[17px]',
			sharp: 'rounded-none',
		}[shape.variant],
	);
</script>

{#snippet triggerContent()}
	{#if triggerLabel && triggerLabelPosition === 'left'}
		<span class={cn('text-muted-foreground px-1 select-none', sizeClasses.text)}>
			{triggerLabel}
		</span>
	{/if}
	<ColorTile color={swatchColor} size={compact ? 16 : 20} />
	{#if triggerShowValue}
		<span class={cn('text-foreground tabular-nums', sizeClasses.text)}>
			{valueLabel}
		</span>
	{/if}
	{#if triggerLabel && triggerLabelPosition === 'right'}
		<span class={cn('text-muted-foreground px-1 select-none', sizeClasses.text)}>
			{triggerLabel}
		</span>
	{/if}
{/snippet}

<!-- A size prop pins the whole compound (trigger + portalled panel — Svelte
     context crosses portals) to one step of the ladder. -->
{#snippet root()}
	<!-- A trigger field with a remove button stays live under the panel. -->
	<PopupShield {open} anchor={triggerShowRemove ? () => fieldRef : undefined} />
	<!-- Non-modal: the page keeps scrolling and the Positioner tracks the
	     anchor, so the panel follows its trigger instead of detaching. -->
	<!-- Svelte: a no-op setter keeps the Root controlled, as in Base UI (PORTING.md, Controlled roots). -->
	<Popover.Root
		bind:open={() => popupExit.rootOpen, () => {}}
		onOpenChange={popupExit.onOpenChange}
		{actionsRef}
		modal={false}
	>
		<div bind:this={ref} class="inline-flex">
			{#if triggerShowRemove}
				<div
					bind:this={fieldRef}
					data-slot="color-picker-trigger-field"
					class={cn(
						'relative inline-flex items-center border border-border bg-transparent p-0.5',
						sizeClasses.control,
						shape.input,
						triggerClassName,
					)}
					{...segmentHover.handlers}
				>
					<FluidHoverHighlight hover={segmentHover} class={cn('z-0', innerRadius)} />
					<!-- 2px field padding + this keeps the content where the
					     single-segment trigger has it. -->
					<Popover.Trigger
						class={cn(
							'relative z-[1] flex h-full items-center outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] cursor-pointer',
							sizeClasses.gap,
							compact ? 'px-1' : 'px-1.5',
							innerRadius,
						)}
						style="font-variation-settings: {fontWeights.normal}"
						{@attach triggerSegmentRef}
					>
						{@render triggerContent()}
					</Popover.Trigger>
					<button
						{@attach removeSegmentRef}
						type="button"
						aria-label="Remove color"
						onclick={() => onTriggerRemove?.()}
						class={cn(
							'relative z-[1] inline-flex h-full shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
							compact ? 'w-6' : 'w-7',
							innerRadius,
						)}
					>
						<XIcon size={14} strokeWidth={1.5} />
					</button>
				</div>
			{:else}
				<Popover.Trigger
					class={cn(
						'flex items-center border border-border bg-transparent hover:bg-hover data-[popup-open]:bg-active transition-colors duration-80 outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] cursor-pointer',
						sizeClasses.gap,
						sizeClasses.control,
						compact ? 'px-1.5' : 'px-2',
						shape.input,
						triggerClassName,
					)}
					style="font-variation-settings: {fontWeights.normal}"
				>
					{@render triggerContent()}
				</Popover.Trigger>
			{/if}
			<Popover.Portal>
				<!-- With the remove button, the panel lines up with the field's
				     edge rather than the open segment's. -->
				<Popover.Positioner
					anchor={triggerShowRemove ? fieldRef : undefined}
					side="bottom"
					align="start"
					sideOffset={6}
					class="z-[var(--z-popover,60)] outline-none"
				>
					<!-- The positioner's data-side flips the 4px enter offset when
					     the panel opens above, as Dropdown's does. The origin stays
					     on the trigger's corner (align="start"): top-left below,
					     bottom-left above. -->
					<!-- The close held Base UI's unmount (preventUnmountOnClose); release it
					     once the exit spring has finished so the close animation
					     fully plays. -->
					<div
						class={cn(popupMotionClass, 'origin-top-left [[data-side=top]_&]:origin-bottom-left')}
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
						<!-- The panel node goes into state, not a ref, so the portal
						     container context re-renders once the node exists. -->
						<Popover.Popup>
							{#snippet render({ children: _children, ...popupProps })}
								<div
									{...mergeProps(popupProps, {
										class: 'outline-none',
									}) as HTMLAttributes<HTMLDivElement>}
									bind:this={panelEl}
								>
									<!-- The format menu portals into this panel, so it lives
									     inside the popover's DOM and scales with it. -->
									<ColorPickerPortalContainer value={panelEl}>
										<SurfaceProvider value={level}>
											<ColorPicker
												{...pickerProps}
												value={currentValue}
												onValueChange={handleValueChange}
												class={cn(surfaceClasses(level, 3), pickerProps.class)}
											/>
										</SurfaceProvider>
									</ColorPickerPortalContainer>
								</div>
							{/snippet}
						</Popover.Popup>
					</div>
				</Popover.Positioner>
			</Popover.Portal>
		</div>
	</Popover.Root>
{/snippet}

{#if size}
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
