<!-- Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ 6c7bfa59 (DropdownMenu) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// DropdownMenu (popup root)
	//
	// Built on Base UI's Menu primitive, which owns the trigger wiring,
	// positioning (collision flipping, anchor tracking), dismissal (outside
	// press, focus-out, Escape), roving highlight, typeahead, and close-on-select.
	// This layer keeps the fluid-hover overlays and the spring open/close
	// animation (Base UI's unmount held back through actionsRef, see
	// usePopupExit).
	// ---------------------------------------------------------------------------
	import { Menu } from '@mattpilott/base-ui-svelte/menu';
	import { useControllableOpen } from '#lib/components/ui/menu-item/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { PopupShield } from '#lib/popup/index.js';
	import {
		setDropdownMenuContext,
		type DropdownMenuActions,
		type DropdownMenuProps,
	} from './dropdown.js';
	import { usePopupExit } from './use-popup-exit.svelte.js';

	let {
		children,
		open: openProp,
		defaultOpen = false,
		onOpenChange,
		disabled = false,
		size,
	}: DropdownMenuProps = $props();

	const [open, setOpen] = useControllableOpen(
		() => openProp,
		() => defaultOpen,
		() => onOpenChange,
	);
	const popupExit = usePopupExit<DropdownMenuActions>(open, setOpen);
	// Whether the last open came from hovering an openOnHover trigger: such a
	// menu leaves focus where it was instead of moving it to its first row.
	const openedByHoverRef = { current: false };
	// The same fact for rendering: a hover-opened menu gets no shield, since
	// the pointer leaving it is what closes it.
	let openedByHover = $state(false);
	// Closed by any route, a parent's own `open` included: the next open
	// starts as a clicked one until Base UI reports a hover.
	$effect.pre(() => {
		if (!open() && openedByHover) openedByHover = false;
	});
	const handleOpenChange = (
		next: boolean,
		details: { preventUnmountOnClose: () => void; reason?: string },
	) => {
		if (next) {
			openedByHoverRef.current = details.reason === 'trigger-hover';
			openedByHover = openedByHoverRef.current;
		}
		popupExit.onOpenChange(next, details);
	};

	setDropdownMenuContext({
		get open() {
			return open();
		},
		actionsRef: popupExit.actionsRef,
		sub: false,
		openedByHoverRef,
	});
</script>

<!-- A size prop pins the whole compound (trigger content + portalled popup —
     Svelte context crosses portals) to one ladder step. -->
{#snippet root()}
	<!-- Non-modal: the page keeps scrolling and the Positioner tracks the
	     anchor, so the popup follows its trigger instead of detaching. -->
	<!-- Svelte: a no-op setter keeps the Root controlled, as in Base UI (PORTING.md, Controlled roots). -->
	<Menu.Root
		bind:open={() => popupExit.rootOpen, () => {}}
		onOpenChange={handleOpenChange}
		actionsRef={popupExit.actionsRef}
		{disabled}
		modal={false}
	>
		{@render children?.()}
	</Menu.Root>
	<PopupShield open={open() && !openedByHover} />
{/snippet}

{#if size}
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
