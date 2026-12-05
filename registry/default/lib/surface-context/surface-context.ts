// Ported from mickadesign/fluid-functionalism registry/default/lib/surface-context.tsx @ 033f95e7
// Svelte: the provider is `surface-provider.svelte`, and `useSurface` returns a getter.
import { getContext, setContext } from 'svelte';

// ---------------------------------------------------------------------------
// The surface level the children sit on, on an 8-step ladder (1 is the page).
// Raised components (menus, popovers, dialogs) read it and pick their own
// level relative to it instead of hard-coding one, then provide their new
// level to what they contain. A menu that hard-codes its background ends up
// the same color as the dialog it opens in and melts into it; reading the
// substrate lands it one step up wherever it opens, with no prop passed down.
// ---------------------------------------------------------------------------

const SurfaceContext = Symbol('SurfaceContext');

// No provider means the page itself.
export function useSurface(): () => number {
	const get = getContext<(() => number) | undefined>(SurfaceContext);
	return get ?? (() => 1);
}

export function setSurfaceContext(get: () => number) {
	setContext(SurfaceContext, get);
}
