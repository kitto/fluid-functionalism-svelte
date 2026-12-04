// Ported from mickadesign/fluid-functionalism tests/omit.test.tsx @ 6c7bfa59
/**
 * Registry components drop props before a spread with omit() rather than a
 * `{ key: _key, ...rest }` destructure: a fresh Next app's lint has no `^_`
 * ignore, so every such binding was a warning in installs. omit() has to keep
 * exactly what the destructure kept, and the components that switched to it
 * have to keep passing the rest through while the dropped props stay off the
 * DOM. These cover the switched sites nothing else renders.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { omit } from '#lib/omit.js';
import { Slider } from '#lib/components/ui/slider/index.js';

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
	// PENDING(accordion): the Base UI accordion is not ported yet. The Radix rows of this file are
	// not ported at all (Radix flavor out of scope).
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('passes HTML props to the root, keeps its own off it, and still opens', () => {});
});

describe('base Accordion (standalone)', () => {
	// PENDING(accordion): as above.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip("renders its root without the primitive's style", () => {});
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
