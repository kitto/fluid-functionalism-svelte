// Ported from mickadesign/fluid-functionalism tests/standard-hover-hook.test.tsx @ d26eb157
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { ACTIVE_ATTR } from '../registry/standard/hooks/use-fluid-hover.svelte.js';
import List from './fixtures/standard-hover/List.svelte';

// Svelte: the Row and List components are fixtures in tests/fixtures/standard-hover.

afterEach(cleanup);

describe('standard hover', () => {
	it('lights the item under the pointer, and nothing over empty space even with nearest', async () => {
		const { getByTestId } = render(List, { onRowClick: () => {} });
		const list = getByTestId('list');
		await fireEvent.mouseEnter(list);
		await fireEvent.mouseMove(getByTestId('row-1'));
		expect(list.dataset.active).toBe('1');
		expect(getByTestId('row-1').hasAttribute(ACTIVE_ATTR)).toBe(true);
		await fireEvent.mouseMove(getByTestId('gap'));
		expect(list.dataset.active).toBe('');
		await fireEvent.mouseMove(getByTestId('row-2'));
		await fireEvent.mouseLeave(list);
		expect(list.dataset.active).toBe('');
	});

	it('never routes a click from a gap to a row', async () => {
		const onRowClick = vi.fn();
		const { getByTestId } = render(List, { onRowClick });
		await fireEvent.mouseMove(getByTestId('row-0'));
		await fireEvent.click(getByTestId('gap'));
		expect(onRowClick).not.toHaveBeenCalled();
	});
});
