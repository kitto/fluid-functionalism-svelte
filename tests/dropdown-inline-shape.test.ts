// Ported from mickadesign/fluid-functionalism tests/dropdown-inline-shape.test.tsx @ 033f95e7
/**
 * The inline Dropdown panel keeps the popup's rounded corners, in both
 * flavors. A class-string edit once dropped `${shape.container}` from the
 * panel and left it square for weeks: nothing else checks the class.
 */
import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { shapeMap } from '#lib/shape-context/index.js';
import InlinePanel from './fixtures/dropdown/InlinePanel.svelte';

// jsdom has no ResizeObserver; the hover hook observes the rows with one.
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

// DIVERGENCE: only the Base UI flavor is ported; upstream also runs this against Radix.
describe.each([['base']] as const)('%s inline dropdown', () => {
	it("rounds the panel with the rounded shape's container radius", () => {
		const { getByRole } = render(InlinePanel);
		const panel = getByRole('group');
		for (const cls of shapeMap.rounded.container.split(' ')) {
			expect(panel.classList).toContain(cls);
		}
	});
});
