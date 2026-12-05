// Ours: the home Showcase's tile order (src/lib/site/bento-order.ts). Upstream checks its
// balance by hand (the comment on displayOrder); here the order is checked against the
// previews, and laid out the way the xl grid's dense flow places it.
import { describe, expect, it } from 'vitest';
import { displayOrder } from '../src/lib/site/bento-order.js';
import { previewMap } from '../src/lib/site/bento-previews/index.js';
import { componentList } from '../src/lib/docs/components.js';

const sizeOf = (slug: string) => componentList.find((c) => c.slug === slug)?.gridSize ?? 'small';

/** CSS grid's dense auto-placement at 3 columns: each item takes the first slot from the top
 *  that fits it; `side: "right"` pins a wide card to columns 2–3. */
function placeXl(order: { slug: string; side?: 'right' }[]) {
	const cells = new Map<string, string>();
	for (const { slug, side } of order) {
		const [w, h] = { small: [1, 1], medium: [2, 1], large: [2, 2] }[sizeOf(slug)];
		for (let row = 0, placed = false; !placed; row++) {
			for (const col of side ? [1] : Array.from({ length: 4 - w }, (_, i) => i)) {
				const span = Array.from({ length: h }, (_, dr) =>
					Array.from({ length: w }, (_, dc) => `${row + dr},${col + dc}`),
				).flat();
				if (span.every((cell) => !cells.has(cell))) {
					for (const cell of span) cells.set(cell, slug);
					placed = true;
					break;
				}
			}
		}
	}
	const rows = Math.max(...[...cells.keys()].map((k) => Number(k.split(',')[0]))) + 1;
	return Array.from({ length: rows }, (_, r) => [0, 1, 2].map((c) => cells.get(`${r},${c}`)));
}

describe('bento order', () => {
	it('draws every preview, once', () => {
		const slugs = displayOrder.map((d) => d.slug);
		expect(new Set(slugs).size).toBe(slugs.length);
		expect([...slugs].sort()).toEqual(Object.keys(previewMap).sort());
	});

	it('names only listed components', () => {
		for (const { slug } of displayOrder) {
			expect(componentList.some((c) => c.slug === slug)).toBe(true);
		}
	});

	it('fills the xl grid with no holes, wide cards alternating', () => {
		const grid = placeXl(displayOrder);
		for (const row of grid) expect(row.every(Boolean)).toBe(true);
		// Each band's wide card sits on the side its entry asks for.
		for (const { slug, side } of displayOrder) {
			if (sizeOf(slug) === 'small') continue;
			const first = grid.find((row) => row.includes(slug))!;
			expect(first.indexOf(slug)).toBe(side === 'right' ? 1 : 0);
		}
	});
});
