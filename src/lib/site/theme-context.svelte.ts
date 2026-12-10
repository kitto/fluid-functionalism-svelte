// Ported from mickadesign/fluid-functionalism registry/default/lib/theme-context.tsx @ d26eb157 (context, swapTheme)
// Svelte: site code. Upstream keeps it under registry/default/lib, but no registry item ships it.
import { getContext, setContext } from 'svelte';

type Theme = 'system' | 'light' | 'dark';

const themeOrder: Theme[] = ['system', 'light', 'dark'];

interface ThemeContextValue {
	theme: Theme;
	setTheme: (theme: Theme) => void;
}

const ThemeContext = Symbol('ThemeContext');

// The page cross-fades between themes as one snapshot (a View Transition),
// on the compositor, instead of every element tweening its own colors.
const CROSS_FADE_CSS =
	'::view-transition-old(root),::view-transition-new(root){animation-duration:180ms;animation-timing-function:ease-in-out}';
// Without View Transitions (or with reduced motion) the swap is instant, and
// components' own color transitions are held off so nothing fades on its own.
const NO_TRANSITIONS_CSS = '*,*::before,*::after{transition:none!important}';

function injectStyle(css: string) {
	const style = document.createElement('style');
	style.textContent = css;
	document.head.appendChild(style);
	return style;
}

/** Runs a theme swap: cross-faded when the browser can, instant otherwise. */
function swapTheme(apply: () => void) {
	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (!reduceMotion && typeof document.startViewTransition === 'function') {
		// The new snapshot is live, so components' own color transitions would
		// still tween inside it: hold them off until the cross-fade ends.
		const style = injectStyle(CROSS_FADE_CSS + NO_TRANSITIONS_CSS);
		const transition = document.startViewTransition(apply);
		// `finished` rejects when a newer swap skips this one; clean up either way.
		const cleanup = () => style.remove();
		transition.finished.then(cleanup, cleanup);
		return;
	}
	const style = injectStyle(NO_TRANSITIONS_CSS);
	apply();
	// Flush the new colors while transitions are off, then let them back on
	// after the next paint.
	void window.getComputedStyle(document.body).color;
	requestAnimationFrame(() => requestAnimationFrame(() => style.remove()));
}

function setThemeContext(value: ThemeContextValue) {
	setContext(ThemeContext, value);
}

/** A live view: read `theme` where it is used. */
function useThemeContext(): ThemeContextValue {
	const ctx = getContext<ThemeContextValue | undefined>(ThemeContext);
	if (!ctx) throw new Error('useThemeContext must be used within a ThemeProvider');
	return ctx;
}

export { themeOrder, swapTheme, setThemeContext, useThemeContext };
export type { Theme, ThemeContextValue };
