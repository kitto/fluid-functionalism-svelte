// Ported from mickadesign/fluid-functionalism lib/docs/preview-playback.ts @ 6c7bfa59
import { getContext, setContext } from 'svelte';

const PreviewPlaybackContext = Symbol('PreviewPlaybackContext');

/** Whether a live preview may run its own animation (an autoplay, a
 *  scripted cursor, a looping example). On by default, so the Showcase and
 *  the docs pages play as before; the changelog plays each preview as it
 *  scrolls into view, under one page-wide Pause. A preview that animates by itself reads this and
 *  holds still while it is false (list it in ANIMATED_PREVIEWS in
 *  app/changelog/previews.tsx so the changelog gives it the button). */
// Svelte: a getter in context, true when no provider set one.
export function setPreviewPlayback(playing: () => boolean) {
	setContext(PreviewPlaybackContext, playing);
}

export function usePreviewPlayback(): () => boolean {
	return getContext<(() => boolean) | undefined>(PreviewPlaybackContext) ?? (() => true);
}
