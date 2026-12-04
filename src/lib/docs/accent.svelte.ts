// Ported from mickadesign/fluid-functionalism lib/docs/accent.tsx @ 6c7bfa59 (context, swatches, useDarkScheme)
import { getContext, setContext } from 'svelte';
import { createSubscriber } from 'svelte/reactivity';
import { ACCENT_ORDER, ACCENT_PRESETS, type AccentPreset } from '#lib/accent.js';

interface AccentContextValue {
	/** The preset: the starter setting, kept even under a custom color. */
	preset: AccentPreset;
	/** The visitor's own color (6-digit hex), overriding the preset. */
	custom: string | null;
	/** The color on screen, on the theme showing now. */
	hex: string;
	/** Whether the dark theme is showing: presets have a shade per theme. */
	dark: boolean;
	/** Picks a preset and drops any custom color. */
	setPreset: (preset: AccentPreset) => void;
	/** Takes any 6-digit hex: a preset's hex selects that preset. */
	setColor: (hex: string) => void;
}

const AccentContext = Symbol('AccentContext');

// The theme showing: a .light or .dark class on <html> pins it, else the OS
// decides. Light on the server, which can't know the OS: the CSS value is
// light-dark() either way, so only JS readers (the picker) wait a frame.
const subscribeScheme = createSubscriber((update) => {
	const media = window.matchMedia('(prefers-color-scheme: dark)');
	const observer = new MutationObserver(update);
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
	media.addEventListener('change', update);
	return () => {
		observer.disconnect();
		media.removeEventListener('change', update);
	};
});

function readDark() {
	const root = document.documentElement.classList;
	if (root.contains('dark')) return true;
	if (root.contains('light')) return false;
	return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Whether the dark theme is showing, read through a getter. */
export function useDarkScheme(): () => boolean {
	return () => {
		if (typeof window === 'undefined') return false;
		subscribeScheme();
		return readDark();
	};
}

export function setAccentContext(value: AccentContextValue) {
	setContext(AccentContext, value);
}

/** The presets as a ColorPicker's swatches, in panel order: each preset's
 *  shade for the theme showing, named in its tooltip. */
const SWATCHES = {
	light: ACCENT_ORDER.map((p) => ({
		color: ACCENT_PRESETS[p].light,
		label: ACCENT_PRESETS[p].label,
	})),
	dark: ACCENT_ORDER.map((p) => ({
		color: ACCENT_PRESETS[p].dark,
		label: ACCENT_PRESETS[p].label,
	})),
};
export function accentSwatches(dark: boolean) {
	return SWATCHES[dark ? 'dark' : 'light'];
}

/** A ColorPicker's parsed color as the 6-digit uppercase hex the accent
 *  stores (it has no alpha). */
export function accentHexOf({ r, g, b }: { r: number; g: number; b: number }): string {
	return (
		'#' +
		[r, g, b]
			.map((v) => Math.round(v).toString(16).padStart(2, '0'))
			.join('')
			.toUpperCase()
	);
}

/** A live view of the accent. */
export function useAccent(): AccentContextValue {
	const ctx = getContext<AccentContextValue | undefined>(AccentContext);
	if (!ctx) throw new Error('useAccent must be used inside AccentProvider');
	return ctx;
}
