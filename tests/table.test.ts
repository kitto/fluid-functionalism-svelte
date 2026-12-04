// Ours: upstream has no Table test beyond the hover and TableEmpty cases (ported in
// fluid-hover-row-renders.test.ts and ui-polish.test.ts). These cover the selection's rules,
// the highlight a row can claim, and the markup weights.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { TABLE_HIGHLIGHT_EVENT } from '#lib/components/ui/table/index.js';
import Selectable from './fixtures/table/Selectable.svelte';

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}

beforeEach(() => {
	vi.stubGlobal('ResizeObserver', globalThis.ResizeObserver ?? ResizeObserverStub);
});
afterEach(() => {
	vi.unstubAllGlobals();
});

/** Which rows draw their rule: header first, then the body rows. */
const ruled = (container: HTMLElement) =>
	Array.from(container.querySelectorAll('tr')).map(
		(tr) => !tr.className.split(/\s+/).includes('*:border-transparent'),
	);

describe('Table', () => {
	it('drops the rules through and above a selected run, and keeps the rest', async () => {
		const { container, rerender } = render(Selectable, { selectedIndices: [] });
		expect(ruled(container)).toEqual([true, true, true, true, true]);
		// Rows 1 and 2 selected: their own rules and row 0's (above row 1) go.
		await rerender({ selectedIndices: [1, 2] });
		expect(ruled(container)).toEqual([true, false, false, false, true]);
		// The first body row selected: the header's rule goes too…
		await rerender({ selectedIndices: [0] });
		expect(ruled(container)).toEqual([false, false, true, true, true]);
		// …unless it keeps it, for a sticky header.
		await rerender({ selectedIndices: [0], keepRule: true });
		expect(ruled(container)).toEqual([true, false, true, true, true]);
	});

	it('moves the highlight to a row that asks for it', () => {
		const { container } = render(Selectable);
		const rows = container.querySelectorAll('tbody tr');
		flushSync(() =>
			rows[2]
				.querySelector('td')!
				.dispatchEvent(new Event(TABLE_HIGHLIGHT_EVENT, { bubbles: true })),
		);
		expect(rows[2].className).toContain('is-active');
		flushSync(() => rows[3].dispatchEvent(new Event(TABLE_HIGHLIGHT_EVENT, { bubbles: true })));
		expect(rows[3].className).toContain('is-active');
		expect(rows[2].className).not.toContain('is-active');
	});

	it('sets the header in semibold and the body in normal weight, through the font axis', () => {
		const { container } = render(Selectable);
		const [head, body] = container.querySelectorAll('tr');
		expect(head.style.fontVariationSettings).toContain('550');
		expect(body.style.fontVariationSettings).toContain('400');
		expect(body.getAttribute('data-fluid-hover-index')).toBe('0');
		expect(head.hasAttribute('data-fluid-hover-index')).toBe(false);
	});
});
