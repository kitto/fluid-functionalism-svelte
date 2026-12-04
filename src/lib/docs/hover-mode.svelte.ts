// Ported from mickadesign/fluid-functionalism lib/docs/hover-mode.tsx @ 6c7bfa59
// Svelte: the provider, override and shortcut are hover-mode-provider.svelte,
// hover-mode-override.svelte and hover-mode-shortcut.svelte; this file keeps the labels and the
// context.
import { getContext, setContext } from 'svelte';
import type { HoverMode } from './site-settings.js';

export const HOVER_MODE_LABELS: Record<HoverMode, string> = {
	fluid: 'Fluid',
	standard: 'Standard',
};

export interface HoverModeContextValue {
	readonly mode: HoverMode;
	setMode: (next: HoverMode) => void;
}

const HoverModeContext = Symbol('HoverModeContext');

export function setHoverModeContext(value: HoverModeContextValue) {
	setContext(HoverModeContext, value);
}

export function getHoverModeContext(): HoverModeContextValue | undefined {
	return getContext<HoverModeContextValue | undefined>(HoverModeContext);
}

/** The hover in effect here. Fluid outside the provider (tests, the OG
 *  stage), which is what an install from `r/` gets.
 *  Svelte: a getter, read during init (PORTING.md, Hooks). */
export function useHoverMode(): () => HoverMode {
	const ctx = getHoverModeContext();
	return () => ctx?.mode ?? 'fluid';
}

export function useHoverModeSetting(): HoverModeContextValue {
	const ctx = getHoverModeContext();
	if (!ctx) throw new Error('useHoverModeSetting must be used inside HoverModeProvider');
	return ctx;
}
