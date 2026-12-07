// Svelte-only: no upstream test. Pins the React portal semantics use-fluid-hover.svelte.ts emulates.
/**
 * React bubbles mouse events through the component tree, so a popup portalled out of the list
 * (a row's menu, the shield laid over the page under it) is still inside the list: the pointer
 * moving onto it is no leave, and the row that opened it stays lit. The DOM fires `mouseleave`
 * there; the hook holds it while a layer rendered inside the list (PORTAL_ORIGIN) is up.
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import type { UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';

// Set by PopupShield on its layer: where it was rendered.
const PORTAL_ORIGIN = Symbol.for('fluid-functionalism.portal-origin');
import List from './fixtures/fluid-hover/List.svelte';

function setup(portal = true) {
	let api!: UseFluidHoverReturn;
	const utils = render(List, {
		expose: (a: UseFluidHoverReturn) => (api = a),
		rows: [vi.fn(), vi.fn(), vi.fn()],
		portal,
	});
	flushSync(() => api.setActiveIndex(1));
	const list = utils.getByTestId('list');
	const layer = utils.queryByTestId('portal') as HTMLElement;
	const leaveTo = (to: Element) => {
		fireEvent.mouseOut(list, { relatedTarget: to });
		fireEvent.mouseLeave(list, { relatedTarget: to });
		flushSync();
	};
	return { ...utils, api: () => api, list, layer, leaveTo };
}

describe('useFluidHover: leaving onto a portalled popup', () => {
	it('keeps the highlight while a popup opened from inside is open', () => {
		const { api, layer, leaveTo } = setup();
		leaveTo(layer);
		expect(api().activeIndex).toBe(1);
	});

	it('lets the leave go once the pointer reaches something else', () => {
		const { api, list, layer, leaveTo } = setup();
		leaveTo(layer);
		// Beside the list in the app, not on the popup's layer: a real leave.
		const outside = document.createElement('div');
		list.parentElement!.appendChild(outside);
		fireEvent.mouseOver(outside);
		flushSync();
		expect(api().activeIndex).toBe(null);
		outside.remove();
	});

	it('coming back inside is no enter', () => {
		const { api, list, layer, leaveTo, getByTestId } = setup();
		leaveTo(layer);
		fireEvent.mouseOver(getByTestId('row-1'));
		fireEvent.mouseEnter(list);
		flushSync();
		expect(api().activeIndex).toBe(1);
		// And the next leave is a real one again.
		const outside = document.createElement('div');
		list.parentElement!.appendChild(outside);
		leaveTo(outside);
		expect(api().activeIndex).toBe(null);
		outside.remove();
	});

	it('holds a leave onto the popup above the shield too', () => {
		const { api, leaveTo } = setup();
		const popup = document.createElement('div');
		document.body.appendChild(popup);
		leaveTo(popup);
		expect(api().activeIndex).toBe(1);
		popup.remove();
	});

	it('is an ordinary leave onto a shield rendered outside the list', () => {
		const { api, list, leaveTo } = setup(false);
		// A popup whose React parent is beside the list (a color picker's panel beside its
		// trigger field): leaving onto it is a leave there too.
		const layer = document.createElement('div');
		layer.dataset.slot = 'popup-shield';
		Object.assign(layer, { [PORTAL_ORIGIN]: list.parentElement });
		document.body.appendChild(layer);
		leaveTo(layer);
		expect(api().activeIndex).toBe(null);
		layer.remove();
	});

	it('lets the leave go once the layer is gone and the pointer moves on', () => {
		const { api, layer, leaveTo } = setup();
		leaveTo(layer);
		layer.remove();
		const other = document.createElement('div');
		document.body.appendChild(other);
		fireEvent.mouseOver(other);
		flushSync();
		expect(api().activeIndex).toBe(null);
		other.remove();
	});
});
