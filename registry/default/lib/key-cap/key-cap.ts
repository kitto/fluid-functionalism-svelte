// Ported from mickadesign/fluid-functionalism registry/default/lib/key-cap.tsx @ 033f95e7
// Svelte: KeyCap and KeyCaps are `key-cap.svelte` and `key-caps.svelte`.
// One look for every keystroke: an 18px filled cap, no outline. `inverted`
// is the same cap on a dark surface (a tooltip, a toast, a primary button).
export const cap =
	'inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-[2px] px-1 font-mono text-[length:var(--fs-micro,11px)] leading-none';

export const tones = {
	default: 'bg-foreground/[0.08] text-muted-foreground',
	inverted: 'bg-background/15 text-background',
};

// The mono face draws ⌘ and the arrows smaller than its letters; the sans
// face draws them at letter size.
export const isGlyph = (key: unknown) => typeof key === 'string' && !/[a-z0-9]/i.test(key);

/** "⇧⌘O" → ["⇧", "⌘", "O"], "Ctrl+K" → ["Ctrl", "K"], "Esc" → ["Esc"].
 *  Spaces separate keys, so a key with a space in its name ("Page Up")
 *  goes in an array: ["Page Up"]. An empty string is no keys. */
export function splitKeys(combo: string): string[] {
	return combo.match(/[⌘⇧⌥⌃]|[^⌘⇧⌥⌃+\s]+|\+$/g) ?? [];
}

const ARIA_KEY_NAMES: Record<string, string> = {
	'⌘': 'Meta',
	Cmd: 'Meta',
	'⇧': 'Shift',
	'⌥': 'Alt',
	Option: 'Alt',
	'⌃': 'Control',
	Ctrl: 'Control',
	'↵': 'Enter',
	'⏎': 'Enter',
	Return: 'Enter',
	'⌫': 'Backspace',
	'⎋': 'Escape',
	Esc: 'Escape',
	'↑': 'ArrowUp',
	'↓': 'ArrowDown',
	'←': 'ArrowLeft',
	'→': 'ArrowRight',
	'␣': 'Space',
};

/** Keys as `aria-keyshortcuts` names them ("⌘↵" → "Meta+Enter"), for an
 *  element whose caps are hidden from assistive tech. */
export function ariaKeyShortcuts(keys: string | readonly string[]): string {
	return (typeof keys === 'string' ? splitKeys(keys) : keys)
		.map((k) => ARIA_KEY_NAMES[k] ?? k)
		.join('+');
}
