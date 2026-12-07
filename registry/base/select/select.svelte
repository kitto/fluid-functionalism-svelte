<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ 033f95e7 (Select) -->
<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import { Select as SelectPrimitive } from '@mattpilott/base-ui-svelte/select';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { PopupShield } from '#lib/popup/index.js';
	import SelectCollect from './select-collect.svelte';
	import {
		selectionAckMs,
		setSelectContext,
		type SelectActions,
		type SelectProps,
	} from './select.js';

	let {
		children,
		// Svelte: `value` is bindable (DIVERGENCES.md, select-base).
		value = $bindable(),
		defaultValue,
		onValueChange,
		disabled = false,
		name,
		required,
		size,
	}: SelectProps = $props();

	// svelte-ignore state_referenced_locally
	let internalValue = $state(defaultValue ?? '');
	let open = $state(false);
	const actionsRef: { current: SelectActions | null } = { current: null };
	const currentValue = $derived(value !== undefined ? value : internalValue);

	// Svelte: the SelectItems hand their `{ value, label }` pairs over from the collecting pass
	// below (see select.ts), for upstream's collectSelectItems. It runs before the primitive's Root,
	// so the server-rendered trigger already shows an initial value's label. A label is the item's
	// children snippet, which Base UI's Value renders.
	// Each pair reads the item's props through getters, so a pair follows its item's `value` and
	// children as they change, as upstream's walk of the children does on every render.
	let collected = $state.raw<{ value: string; label: Snippet }[]>([]);
	const collect = (item: { value: string; label: Snippet }) => {
		collected = [...collected, item];
		return () => {
			collected = collected.filter((entry) => entry !== item);
		};
	};
	const items = $derived(collected.map(({ value, label }) => ({ value, label })));

	// Svelte: the primitive's `value` is bindable, so its own write is vetoed and the value stays
	// here, as upstream's always-controlled root leaves it.
	// `value` takes the change too, so a parent that binds it gets it, even one that starts it
	// unset; upstream's parent takes it from onValueChange instead.
	const handleValueChange = (next: string | null, details: { cancel: () => void }) => {
		details.cancel();
		const v = next ?? '';
		internalValue = v;
		value = v;
		onValueChange?.(v);
	};

	let ackTimeout: ReturnType<typeof setTimeout> | null = null;
	const cancelAckClose = () => {
		if (ackTimeout !== null) {
			clearTimeout(ackTimeout);
			ackTimeout = null;
		}
	};
	onDestroy(cancelAckClose);

	// Picking an item acknowledges before closing: the close is deferred by
	// selectionAckMs so the checkmark draw and the selected background's spring
	// to the picked row are seen. Every other close reason (Escape, outside
	// press, trigger toggle, focus-out) closes immediately and cancels any
	// pending acknowledgment; re-picking within the window restarts it.
	// Every close holds Base UI's unmount for the exit spring. The deferred one
	// holds it now: the opt-out carries over to the close applied later.
	// Svelte: the primitive's `open` is bindable, so the deferred close is vetoed now and
	// replayed through actionsRef.close() when the wait ends, which holds the unmount again.
	const handleOpenChange = (
		nextOpen: boolean,
		eventDetails: { reason: string; preventUnmountOnClose: () => void; cancel: () => void },
	) => {
		if (!nextOpen) eventDetails.preventUnmountOnClose();
		if (!nextOpen && eventDetails.reason === 'item-press') {
			cancelAckClose();
			eventDetails.cancel();
			ackTimeout = setTimeout(() => {
				ackTimeout = null;
				if (actionsRef.current) actionsRef.current.close();
				else open = false;
			}, selectionAckMs);
			return;
		}
		cancelAckClose();
		open = nextOpen;
	};

	setSelectContext({
		get value() {
			return currentValue;
		},
		get open() {
			return open;
		},
		actionsRef,
		collect,
	});
</script>

<!-- A size prop pins the whole compound (trigger + portalled popup — Svelte
     context crosses portals) to one step of the ladder. -->
{#snippet root()}
	<!-- Always controlled; "" (no selection) maps to Base UI's null.
	     Non-modal: the page keeps scrolling and the Positioner tracks the
	     anchor, so the popup follows its trigger instead of detaching. -->
	<!-- Svelte: the collecting pass (see SelectCollector in select.ts). -->
	<SelectCollect>{@render children()}</SelectCollect>
	<SelectPrimitive.Root
		value={currentValue === '' ? null : currentValue}
		onValueChange={handleValueChange}
		{open}
		onOpenChange={handleOpenChange}
		{actionsRef}
		{items}
		{disabled}
		{name}
		{required}
		modal={false}
	>
		{@render children()}
	</SelectPrimitive.Root>
	<PopupShield {open} />
{/snippet}

{#if size}
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
