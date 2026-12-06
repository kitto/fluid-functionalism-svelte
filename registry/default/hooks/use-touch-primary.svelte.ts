// Ported from mickadesign/fluid-functionalism registry/default/hooks/use-touch-primary.tsx @ 033f95e7

// Adapted from Lina by SameerJS6 (https://lina.sameer.sh) — use-has-primary-touch.
// Detects touch-primary devices (coarse pointer + touch points), updating live
// on pointer-mode and media-query changes. Returns false on the server and the
// first client render, so the non-touch branch is the hydration-stable default.
// Svelte: returns a getter.
export function useTouchPrimary(): () => boolean {
	let isTouchPrimary = $state(false);

	$effect(() => {
		if (typeof window === 'undefined') return;

		const controller = new AbortController();
		const { signal } = controller;

		const handleTouch = () => {
			const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
			const prefersTouch = window.matchMedia('(pointer: coarse)').matches;
			isTouchPrimary = hasTouch && prefersTouch;
		};

		const mq = window.matchMedia('(pointer: coarse)');
		mq.addEventListener('change', handleTouch, { signal });
		window.addEventListener('pointerdown', handleTouch, { signal });

		handleTouch();

		return () => controller.abort();
	});

	return () => isTouchPrimary;
}
