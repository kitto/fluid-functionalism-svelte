// Ported from mickadesign/fluid-functionalism lib/docs/icon-playground.tsx @ 6c7bfa59 (context)
import { getContext, setContext } from 'svelte';
import type { IconLibrary } from './icon-map.js';

export { iconLibraryOrder, iconLibraryLabels, type IconLibrary } from './icon-map.js';

interface IconPlaygroundContextValue {
	iconLibrary: IconLibrary;
	setIconLibrary: (lib: IconLibrary) => void;
}

const IconPlaygroundContext = Symbol('IconPlaygroundContext');

export function setIconPlaygroundContext(value: IconPlaygroundContextValue) {
	setContext(IconPlaygroundContext, value);
}

/**
 * Returns the current icon library and setter, as a live view.
 * Throws if used outside IconPlaygroundProvider.
 */
export function useIconLibrary(): IconPlaygroundContextValue {
	const ctx = getContext<IconPlaygroundContextValue | undefined>(IconPlaygroundContext);
	if (!ctx) throw new Error('useIconLibrary must be used within an IconPlaygroundProvider');
	return ctx;
}
