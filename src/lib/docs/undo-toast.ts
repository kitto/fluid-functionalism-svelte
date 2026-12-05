// Ported from mickadesign/fluid-functionalism lib/docs/undo-toast.tsx @ 6c7bfa59 (showUndoToast)
// The toast for an action that can be taken back (a deleted row, a
// deleted view): the message and an Undo button with its keys, inverted
// like a tooltip. Built on Sonner.
// Svelte: svelte-sonner; the site's one Toaster (settings-toast.svelte) shows it, so there is no
// UndoToaster.
import { toast } from 'svelte-sonner';
import UndoToast from './undo-toast.svelte';

/** Says what was done, with its way back. One slot: a second one replaces
 *  the first. Held 6s, so there is time to reach the button. */
export function showUndoToast(message: string, onUndo: () => void) {
	toast.custom(UndoToast, {
		componentProps: {
			message,
			onUndo: () => {
				onUndo();
				toast.dismiss('undo');
			},
		},
		id: 'undo',
		duration: 6000,
		// A custom toast's <li> shrinks to fit and left-aligns inside the
		// centered list; full width lets the body's mx-auto center it.
		style: 'width: 100%',
	});
}
