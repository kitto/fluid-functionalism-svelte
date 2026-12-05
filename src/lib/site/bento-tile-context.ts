// Ported from mickadesign/fluid-functionalism app/components/bento-card.tsx @ 033f95e7 (BentoTileContext)
import { getContext, setContext } from 'svelte';

const BentoTileContext = Symbol('BentoTileContext');

/** True inside a home Showcase tile (a 300px grid row). Previews that
 *  also serve the full /demo stage and the /compare pairs read it to trim
 *  themselves for the tile alone. */
export function setBentoTile(inTile: boolean) {
	setContext(BentoTileContext, inTile);
}

export function useBentoTile(): boolean {
	return getContext<boolean | undefined>(BentoTileContext) ?? false;
}
