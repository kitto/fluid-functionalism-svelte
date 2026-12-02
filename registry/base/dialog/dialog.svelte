<!-- Ported from mickadesign/fluid-functionalism registry/base/dialog.tsx @ 1f716642 (Dialog) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { Dialog as DialogPrimitive } from '@kitto/base-ui-svelte/dialog';
	import { setDialogExitContext, type DialogActions, type DialogProps } from './dialog.js';
	import { usePopupExit } from './use-popup-exit.svelte.js';

	let {
		children,
		open: openProp,
		defaultOpen = false,
		onOpenChange,
		modal,
	}: DialogProps = $props();

	let uncontrolledOpen = $state(untrack(() => defaultOpen));
	const open = $derived(openProp ?? uncontrolledOpen);
	const setOpen = (next: boolean) => {
		if (openProp === undefined) uncontrolledOpen = next;
		onOpenChange?.(next);
	};
	const popupExit = usePopupExit<DialogActions>(() => open, setOpen);
	setDialogExitContext({
		get open() {
			return open;
		},
		actionsRef: popupExit.actionsRef,
	});
</script>

<DialogPrimitive.Root
	open={popupExit.rootOpen}
	onOpenChange={popupExit.onOpenChange}
	actionsRef={popupExit.actionsRef}
	{modal}
>
	{@render children?.()}
</DialogPrimitive.Root>
