<!-- Ported from mickadesign/fluid-functionalism registry/base/date-picker.tsx @ 033f95e7 (DatePickerPopover) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// DatePicker on Base UI Popover. Base UI owns positioning, the portal,
	// outside press and focus-out dismissal, Escape, and focus return to the
	// trigger; the calendar moves focus to the selected day itself. Every close
	// holds the unmount, and the frame releases it through actionsRef once the
	// exit spring ends. A close made by the picker itself, such as after a pick,
	// is replayed through the root so it gets the same held unmount.
	// ---------------------------------------------------------------------------
	import { Popover as PopoverPrimitive } from '@mattpilott/base-ui-svelte/popover';
	import { cn } from '#lib/utils.js';
	import { spring, exitFallbackMs } from '#lib/springs.js';
	import { PopupShield } from '#lib/popup/index.js';
	import {
		DatePickerPopupFrame,
		type DatePickerPopoverProps,
	} from '#lib/components/ui/date-picker-core/index.js';
	import { usePopupExit } from './use-popup-exit.svelte.js';

	type PopupActions = { unmount: () => void; close: () => void };

	let {
		open,
		onOpenChange,
		kind,
		anchor,
		anchorRef,
		liveRef,
		escapeBlocked,
		align = 'start',
		class: className,
		children,
	}: DatePickerPopoverProps = $props();

	const popupExit = usePopupExit<PopupActions>(
		() => open,
		(next) => onOpenChange(next),
	);
	const { actionsRef } = popupExit;

	// Fallback release for the deferred unmount, for throttled tabs where the
	// exit's animation callback stalls.
	$effect(() => {
		if (open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), exitFallbackMs(spring.fast));
		return () => clearTimeout(id);
	});
</script>

<!-- The picker's own segments stay live under the open popover. -->
<PopupShield {open} anchor={liveRef ?? anchorRef} />
<!-- Svelte: a no-op setter keeps the Root controlled, as in Base UI (PORTING.md, Controlled roots). -->
<PopoverPrimitive.Root
	bind:open={() => popupExit.rootOpen, () => {}}
	{actionsRef}
	modal={false}
	onOpenChange={(next, details) => {
		if (!next) {
			// A press on the time field itself is not "outside", and Escape
			// during a range pick undoes the pick instead of closing.
			if (
				details.reason === 'outside-press' &&
				anchorRef?.()?.contains(details.event?.target as Node)
			) {
				return;
			}
			if (details.reason === 'escape-key' && escapeBlocked?.()) return;
		}
		popupExit.onOpenChange(next, details);
	}}
>
	{#if kind === 'trigger'}
		<PopoverPrimitive.Trigger>
			{#snippet render(props)}{@render anchor(props)}{/snippet}
		</PopoverPrimitive.Trigger>
	{:else}
		{@render anchor({})}
	{/if}
	<PopoverPrimitive.Portal>
		<PopoverPrimitive.Positioner
			side="bottom"
			{align}
			sideOffset={6}
			collisionPadding={8}
			anchor={kind === 'anchor' ? anchorRef?.() : undefined}
			class="z-[var(--z-popover,60)] outline-none [--popup-available-height:var(--available-height)]"
		>
			<!-- The calendar focuses its day; a time field keeps focus. -->
			<PopoverPrimitive.Popup
				initialFocus={false}
				finalFocus={kind === 'trigger'}
				class={cn('outline-none')}
			>
				<DatePickerPopupFrame
					{open}
					onExitComplete={() => actionsRef.current?.unmount()}
					class={className}
				>
					{@render children()}
				</DatePickerPopupFrame>
			</PopoverPrimitive.Popup>
		</PopoverPrimitive.Positioner>
	</PopoverPrimitive.Portal>
</PopoverPrimitive.Root>
