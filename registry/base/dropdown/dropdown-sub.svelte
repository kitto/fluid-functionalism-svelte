<!-- Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ d26eb157 (DropdownSub) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// DropdownSub, DropdownSubTrigger, DropdownSubContent (submenus)
	//
	//   <DropdownSub>
	//     <DropdownSubTrigger index={2} icon={Palette} label="Theme" />
	//     <DropdownSubContent checkedIndex={theme}>
	//       <MenuItem index={0} label="Light" checked={theme === 0} … />
	//     </DropdownSubContent>
	//   </DropdownSub>
	//
	// Base UI's SubmenuRoot owns hover-to-open, the safe area, →/← and Escape.
	// DropdownSub gives its content its own open state (and deferred unmount),
	// so DropdownSubContent is the same popup as DropdownContent, beside its
	// trigger row instead of below a trigger. The trigger is a MenuItem with a
	// trailing chevron, indexed among its parent's rows; the submenu's rows
	// index from 0 again.
	// ---------------------------------------------------------------------------
	import { Menu } from '@mattpilott/base-ui-svelte/menu';
	import { useControllableOpen } from '#lib/components/ui/menu-item/index.js';
	import {
		setDropdownMenuContext,
		type DropdownMenuActions,
		type DropdownSubProps,
	} from './dropdown.js';
	import { usePopupExit } from './use-popup-exit.svelte.js';

	let { children, open: openProp, defaultOpen = false, onOpenChange }: DropdownSubProps = $props();

	const [open, setOpen] = useControllableOpen(
		() => openProp,
		() => defaultOpen,
		() => onOpenChange,
	);
	const popupExit = usePopupExit<DropdownMenuActions>(open, setOpen);

	setDropdownMenuContext({
		get open() {
			return open();
		},
		actionsRef: popupExit.actionsRef,
		sub: true,
	});
</script>

<!-- Svelte: a no-op setter keeps the Root controlled, as in Base UI (PORTING.md, Controlled roots). -->
<Menu.SubmenuRoot
	bind:open={() => popupExit.rootOpen, () => {}}
	onOpenChange={popupExit.onOpenChange}
	actionsRef={popupExit.actionsRef}
>
	{@render children?.()}
</Menu.SubmenuRoot>
