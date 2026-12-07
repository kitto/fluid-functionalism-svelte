// @vitest-environment node
/**
 * Svelte: no upstream case. motion/react writes a motion element's first frame into the server
 * markup; the adapter's attachment runs only in the browser, so `motionStyle` gives the server
 * the same frame (framer-motion's makeLatestValues: `initial`, else `animate` under
 * `initial={false}`).
 */
import { describe, expect, it } from 'vitest';
import { motionStyle } from '../registry/default/lib/motion/index.js';

describe('motionStyle', () => {
	it('draws `initial`, the first keyframe of the entrance', () => {
		expect(
			motionStyle(() => ({ initial: { opacity: 0, y: 14, scale: 0.96 }, animate: { opacity: 1 } })),
		).toBe('opacity: 0; transform: translateY(14px) scale(0.96)');
	});

	it('draws `animate` under `initial: false`, its last keyframe', () => {
		expect(motionStyle(() => ({ initial: false, animate: { width: [0, 256], x: '-50%' } }))).toBe(
			'width: 256px; transform: translateX(-50%)',
		);
	});

	it('draws nothing without `initial`, as motion/react', () => {
		expect(motionStyle(() => ({ animate: { opacity: 1 } }))).toBeUndefined();
	});

	it("gives lengths px, angles deg and an origin motion's defaults", () => {
		expect(
			motionStyle(() => ({ initial: { height: 0, rotate: 90, originX: 0, borderRadius: 8 } })),
		).toBe(
			'height: 0px; border-radius: 8px; transform: rotate(90deg); transform-origin: 0% 50% 0px',
		);
	});

	it('leaves SVG path drawing to the attachment', () => {
		expect(motionStyle(() => ({ initial: { pathLength: 0, opacity: 0 } }))).toBe('opacity: 0');
	});

	it('appends a fixed extra style', () => {
		expect(motionStyle(() => ({ initial: false, animate: { opacity: 1 } }), 'color: red')).toBe(
			'opacity: 1; color: red',
		);
		expect(motionStyle(() => ({ animate: { opacity: 1 } }), 'color: red')).toBe('color: red');
	});
});
