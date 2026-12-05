// Ported from mickadesign/fluid-functionalism tests/omit.test.tsx @ 033f95e7
/**
 * Registry components drop props before a spread with omit() rather than a
 * `{ key: _key, ...rest }` destructure: a fresh Next app's lint has no `^_`
 * ignore, so every such binding was a warning in installs. omit() has to keep
 * exactly what the destructure kept, and the components that switched to it
 * have to keep passing the rest through while the dropped props stay off the
 * DOM. These cover the switched sites nothing else renders.
 */
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { omit } from '#lib/omit.js';
import { Slider } from '#lib/components/ui/slider/index.js';
import OmitGroup from './fixtures/accordion/OmitGroup.svelte';
import OmitStandalone from './fixtures/accordion/OmitStandalone.svelte';

// jsdom has no ResizeObserver; the hover hook and the sliders observe with one.
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

describe('omit', () => {
	it('keeps what a rest destructure keeps, in the same order', () => {
		const tag = Symbol('tag');
		const source = { a: 1, b: undefined, c: 3, [tag]: 4 };
		const { a: _a, c: _c, ...expected } = source;
		const result = omit(source, ['a', 'c']);
		expect(result).toEqual(expected);
		expect(Object.keys(result)).toEqual(Object.keys(expected));
		expect('b' in result).toBe(true);
		expect(Object.getOwnPropertySymbols(result)).toEqual([tag]);
	});

	it('leaves the source alone', () => {
		const source = Object.freeze({ a: 1, b: 2 });
		expect(omit(source, ['a'])).toEqual({ b: 2 });
		expect(source).toEqual({ a: 1, b: 2 });
	});
});

describe('base AccordionGroup', () => {
	// Svelte: the Radix rows of this file are not ported (Radix flavor out of scope).
	it('passes HTML props to the root, keeps its own off it, and still opens', async () => {
		const { getByTestId } = render(OmitGroup);
		const root = getByTestId('group');
		expect(root.getAttribute('aria-label')).toBe('FAQ');
		for (const attr of ['type', 'collapsible', 'defaultvalue', 'value']) {
			// oxlint-disable-next-line vitest/valid-expect -- Vitest takes a message second; upstream's line.
			expect(root.hasAttribute(attr), attr).toBe(false);
		}
		const second = root.querySelectorAll('button[aria-expanded]')[1];
		expect(second.getAttribute('aria-expanded')).toBe('false');
		await fireEvent.click(second);
		expect(second.getAttribute('aria-expanded')).toBe('true');
	});
});

describe('base Accordion (standalone)', () => {
	it("renders its root without the primitive's style", () => {
		const { getByTestId } = render(OmitStandalone);
		expect(getByTestId('solo').hasAttribute('style')).toBe(false);
	});
});

describe('base Slider', () => {
	// Svelte: the Radix row of this file is not ported (Radix flavor out of scope).
	it('passes HTML props through on both engines; compact-only props pick the compact one', () => {
		const noop = () => {};
		const comfortable = render(Slider, {
			value: 40,
			onChange: noop,
			label: 'Volume',
			'data-testid': 'slider',
		});
		const comfortableRoot = comfortable.getByTestId('slider');
		const comfortableMarkup = comfortable.container.innerHTML;
		comfortable.unmount();

		// Presence, not truthiness: an explicit false still routes.
		const compact = render(Slider, {
			value: 40,
			onChange: noop,
			label: 'Volume',
			showValue: false,
			'data-testid': 'slider',
		});
		expect(compact.getByTestId('slider')).toBeTruthy();
		expect(compact.container.innerHTML).not.toBe(comfortableMarkup);
		expect(comfortableRoot.hasAttribute('showvalue')).toBe(false);
	});
});

describe('base Tooltip', () => {
	// PENDING(tooltip): the Base UI tooltip is not ported yet.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('renders its popup when forced open', () => {});
});
