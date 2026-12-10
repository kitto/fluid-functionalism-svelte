// Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/card.tsx @ d26eb157 (useCardArt)
import { useAccent } from './accent.svelte.js';
import { CARD_BANNER, CARD_THUMB, tintCardArt } from './card-art.js';

/** The banner and logo in the visitor's accent, on the theme showing. */
// Svelte: getters, so a reader follows the accent.
export function useCardArt() {
	const accent = useAccent();
	const banner = $derived(tintCardArt(CARD_BANNER, accent.hex));
	const thumb = $derived(tintCardArt(CARD_THUMB, accent.hex));
	return {
		get banner() {
			return banner;
		},
		get thumb() {
			return thumb;
		},
	};
}
