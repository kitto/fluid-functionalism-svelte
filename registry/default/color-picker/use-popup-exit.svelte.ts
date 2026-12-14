// Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ d26eb157 (usePopupExit)
// Each Base UI popup folder carries its own copy, as upstream's files do: registry items install
// one by one. tests/popup-exit-sync.node.test.ts keeps the copies identical.
import { untrack } from 'svelte';

// Base UI unmounts a closing popup once the animations it can detect on the
// popup element end. It misses the Motion exit spring, which it cuts.
// A close that calls preventUnmountOnClose() in onOpenChange stays mounted
// until the content calls actionsRef.unmount(). A close made by setting
// `open` never reaches onOpenChange, so the root stays open until that close
// is replayed through actionsRef.close(), which does.
// Svelte: `open` is a getter; the actions type is generic, so every copy is the same file.
export function usePopupExit<Actions extends { close: () => void }>(
	open: () => boolean,
	setOpen: (open: boolean) => void,
) {
	const actionsRef: { current: Actions | null } = { current: null };
	let rootOpen = $state(untrack(open));
	// Svelte: upstream raises rootOpen during render when `open` turns true and
	// replays a close from a layout effect; a pre-effect does both before the
	// DOM updates.
	$effect.pre(() => {
		const isOpen = open();
		untrack(() => {
			if (isOpen) {
				rootOpen = true;
				return;
			}
			if (!rootOpen) return;
			// The root fills actionsRef before this effect runs; without it, close
			// straight away rather than stay open.
			if (actionsRef.current) actionsRef.current.close();
			else rootOpen = false;
		});
	});
	const onOpenChange = (next: boolean, details: { preventUnmountOnClose: () => void }) => {
		if (!next) {
			details.preventUnmountOnClose();
			rootOpen = false;
		}
		// A replayed close finds `open` already false: nothing to report.
		if (next !== untrack(open)) setOpen(next);
	};
	return {
		actionsRef,
		get rootOpen() {
			return open() || rootOpen;
		},
		onOpenChange,
	};
}
