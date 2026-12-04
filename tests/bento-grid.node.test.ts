// Ours: the home Showcase's tile order (src/lib/site/bento-order.ts). Upstream checks its
// balance by hand (the comment on displayOrder); here the interim order is checked against the
// previews this port has, and laid out the way the xl grid's dense flow places it.
import { describe, expect, it } from 'vitest';
import { bentoOrder, displayOrder, interimOrder } from '../src/lib/site/bento-order.js';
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
	it('draws every preview this port has, once', () => {
		const slugs = interimOrder.map((d) => d.slug);
		expect(new Set(slugs).size).toBe(slugs.length);
		expect([...slugs].sort()).toEqual(Object.keys(previewMap).sort());
	});

	it('names only listed components', () => {
		for (const { slug } of [...displayOrder, ...interimOrder]) {
			expect(componentList.some((c) => c.slug === slug)).toBe(true);
		}
	});

	it("keeps upstream's sides and sequence", () => {
		const upstream = displayOrder.filter((d) => d.slug in previewMap);
		const wide = (list: typeof displayOrder) =>
			list.filter((d) => sizeOf(d.slug) !== 'small').map((d) => `${d.slug}:${d.side ?? 'left'}`);
		expect(wide(interimOrder)).toEqual(wide(upstream));
	});

	it('fills the xl grid with no holes but the last row, wide cards alternating', () => {
		const grid = placeXl(interimOrder);
		for (const row of grid.slice(0, -1)) expect(row.every(Boolean)).toBe(true);
		// Each band's wide card sits on the side its entry asks for.
		for (const { slug, side } of interimOrder) {
			if (sizeOf(slug) === 'small') continue;
			const first = grid.find((row) => row.includes(slug))!;
			expect(first.indexOf(slug)).toBe(side === 'right' ? 1 : 0);
		}
	});

	it("uses upstream's order once every tile has a preview", () => {
		expect(bentoOrder(() => true)).toBe(displayOrder);
		expect(bentoOrder((slug) => slug in previewMap)).toBe(interimOrder);
	});
});
