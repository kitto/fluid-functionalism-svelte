// Ported from mickadesign/fluid-functionalism tests/shape-context.test.ts @ 033f95e7
import { describe, expect, it } from 'vitest';
import { nestedRadius, shapeMap } from '#lib/shape-context/index.js';

describe('nested border radii', () => {
	it('derives an inner radius from the visible inset and border', () => {
		expect(nestedRadius(28, 12)).toBe(16);
		expect(nestedRadius(13, 4, 1)).toBe(8);
	});

	it('clamps the inner radius at zero', () => {
		expect(nestedRadius(8, 12)).toBe(0);
	});

	it.each([shapeMap.rounded, shapeMap.pill].map((s) => [s.variant, s] as const))(
		'%s keeps the fixed popup pair concentric around p-1',
		(_variant, shape) => {
			expect(shape.containerRadius).toBe(shape.bgRadius + 4);
		},
	);

	// Square on square needs no concentric offset: sharp is 1px all the way out.
	it('keeps every sharp radius at 1px', () => {
		const { bgRadius, containerRadius, mergedRadius } = shapeMap.sharp;
		expect([bgRadius, containerRadius, mergedRadius]).toEqual([1, 1, 1]);
	});
});

// The R shortcut and settings list shapes in display order, while preset links
// pack them by index (so their order can never change). Both must name every
// shape the map defines, or a new variant goes missing from one of them.
describe('shape lists', () => {
	// PENDING(docs-presets): the site settings and preset codecs are docs-site features, not ported.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('settings and the R cycle list every shape', () => {});

	// PENDING(docs-presets): as above.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('every preset encodes every shape, rounded first as the default', () => {});
});
