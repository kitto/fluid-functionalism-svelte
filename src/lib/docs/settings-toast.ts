// Ported from mickadesign/fluid-functionalism lib/docs/settings-toast.tsx @ 6c7bfa59 (showShortcutToast, showSuccessToast)
// Svelte: svelte-sonner for sonner, the same toast library's Svelte port. The toast bodies
// are shortcut-toast.svelte and success-toast.svelte; the watcher is settings-toast.svelte.
import { toast } from 'svelte-sonner';
import ShortcutToast from './shortcut-toast.svelte';
import SuccessToast from './success-toast.svelte';

const TOAST_MS = 2000;

// Monotonic press counter shared by every shortcut toast — a repeat press
// updates the single toast in place and replays its pressed-state dip.
let pressSeq = 0;

/** Surface a shortcut-driven change the way the settings shortcuts do — the
 *  key as an inverted chip beside the message, one toast slot for all of
 *  them. Exported for shortcuts whose state lives outside this watcher (the
 *  sidebar's "[", the properties panel's "]"). */
export function showShortcutToast(keyLabel: string, message: string) {
	const press = ++pressSeq;
	toast.custom(ShortcutToast, {
		componentProps: { keyLabel, message, press },
		id: 'settings-shortcut',
		duration: TOAST_MS,
		// A custom toast's <li> shrinks to fit and left-aligns inside the
		// centered 356px-wide list; full width lets the body's mx-auto center.
		style: 'width: 100%',
	});
}

/** Surface a completed action (a command menu pick, a copy) in the same
 *  shell as the shortcut toasts — fit to its text, control height, inverted
 *  colors — with a check where the key cap would be. Its own slot, so a
 *  shortcut toast and a success toast never fight over one. */
export function showSuccessToast(message: string) {
	toast.custom(SuccessToast, {
		componentProps: { message },
		id: 'site-success',
		duration: TOAST_MS,
		style: 'width: 100%',
	});
}

// An action that can be taken back (a delete) has its own toast, shared
// with the DataTable preset's install: see undo-toast.ts.
export { showUndoToast } from './undo-toast.js';
