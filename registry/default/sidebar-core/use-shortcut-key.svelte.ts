// Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 033f95e7 (useShortcutKey)
import {
	SIDEBAR_KEYBOARD_SHORTCUT,
	SIDEBAR_KEYBOARD_SHORTCUT_RIGHT,
	useSidebar,
} from './sidebar-core.svelte.js';

/** The tooltips always show the toggle keystroke, falling back to the
 *  side's default key even when the provider's binding is disabled.
 *  Svelte: returns a getter. */
export function useShortcutKey(): () => string {
	const sidebar = useSidebar();
	return () =>
		sidebar.shortcut ??
		(sidebar.side === 'right' ? SIDEBAR_KEYBOARD_SHORTCUT_RIGHT : SIDEBAR_KEYBOARD_SHORTCUT);
}
