import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/svelte';
import { afterEach } from 'vitest';

// jsdom has no matchMedia, which `prefersReducedMotion` (svelte/motion) reads on import. Upstream's
// component tests stub it file by file; one stub here covers every file.
if (typeof window !== 'undefined' && !window.matchMedia) {
	window.matchMedia = ((query: string) => ({
		matches: false,
		media: query,
		onchange: null,
		addEventListener() {},
		removeEventListener() {},
		addListener() {},
		removeListener() {},
		dispatchEvent: () => false,
	})) as typeof window.matchMedia;
}

// jsdom has no Web Animations API. Svelte transitions (`out:presence`, the AnimatePresence stand-in)
// time themselves with `element.animate`, so jsdom gets a timer-backed stand-in. It goes on
// HTMLElement and SVGElement, not Element: motion checks `Element.prototype` for WAAPI and must stay
// on its JS frameloop here, as it does under upstream's jsdom run.
if (typeof window !== 'undefined' && !('animate' in Element.prototype)) {
	function animate(
		this: Element,
		_keyframes: unknown,
		options?: number | KeyframeAnimationOptions,
	) {
		const duration = typeof options === 'number' ? options : Number(options?.duration ?? 0);
		const started = performance.now();
		const animation = {
			playState: 'running' as AnimationPlayState,
			effect: null as AnimationEffect | null,
			onfinish: null as null | (() => void),
			get currentTime() {
				return Math.min(performance.now() - started, duration);
			},
			cancel() {
				clearTimeout(timer);
				animation.playState = 'idle';
			},
			finish() {
				clearTimeout(timer);
				animation.playState = 'finished';
				animation.onfinish?.();
			},
		};
		const timer = setTimeout(() => animation.finish(), duration);
		return animation as unknown as Animation;
	}
	HTMLElement.prototype.animate = animate;
	SVGElement.prototype.animate = animate;
}

// jsdom has no `getAnimations`. Base UI's ScrollArea viewport calls it a tick after mounting, where
// ResizeObserver exists (the tests stub it), to wait for transform animations before measuring.
// Without a stand-in that timer throws after the test. Upstream's preset-parity helper installs
// the same empty one.
if (typeof window !== 'undefined' && typeof Element.prototype.getAnimations !== 'function') {
	Element.prototype.getAnimations = () => [];
}

afterEach(() => cleanup());
