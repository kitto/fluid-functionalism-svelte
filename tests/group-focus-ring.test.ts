// Ported from mickadesign/fluid-functionalism tests/group-focus-ring.test.tsx @ 033f95e7
// Svelte: upstream runs these for its Radix and Base UI flavors; the Radix flavor is out of this
// port's scope, so only Base UI's run.
/**
 * Checkbox and radio groups: a click focuses the row without drawing the
 * keyboard focus ring. The row's mousedown moves focus onto the row with a
 * script focus() call, and Chrome reports that focus as :focus-visible, so the
 * groups have to tell a pointer focus apart on their own. Arrow keys still
 * draw the ring right after a click.
 */
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FocusGroup from './fixtures/choice/FocusGroup.svelte';

beforeEach(() => {
	// jsdom never matches :focus-visible. Chrome matches it for any script
	// focus(), the mousedown redirect included, which is what the groups face.
	const matches = Element.prototype.matches;
	vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
		this: Element,
		selector: string,
	) {
		if (selector === ':focus-visible') return this === document.activeElement;
		return matches.call(this, selector);
	});
	// The ring follows the row's measured rect; jsdom lays nothing out.
	vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
	vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(36);
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

const groups: [string, 'checkbox' | 'radio'][] = [
	['Base UI checkbox group', 'checkbox'],
	['Base UI radio group', 'radio'],
];

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

describe.each(groups)('%s', (_name, role) => {
	it('draws no ring on a click, and draws it again on arrow keys', async () => {
		const view = render(FocusGroup, { role });
		// Two frames: registration schedules the measurement, which then publishes.
		await nextFrame();
		await nextFrame();
		const ring = () => view.container.querySelector('[class*="--focus-ring"]');
		const row = view.getByRole(role, { name: 'Bananas' });

		await fireEvent.mouseDown(row);
		expect(document.activeElement).toBe(row);
		expect(ring()).toBeNull();

		await fireEvent.keyDown(row, { key: 'ArrowDown' });
		expect(document.activeElement).toBe(view.getByRole(role, { name: 'Cherries' }));
		expect(ring()).not.toBeNull();
	});
});
