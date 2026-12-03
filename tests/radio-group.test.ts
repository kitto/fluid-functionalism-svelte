// Ours: upstream's radio tests cover the focus ring (group-focus-ring.test.ts). These pin the
// rest of what registry/base/radio-group.tsx promises: value mode reports through
// onValueChange, arrows select as native radios do, and a group with nothing selected keeps
// its first row tabbable.
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RadioModes from './fixtures/choice/RadioModes.svelte';

afterEach(cleanup);

const tabStops = () =>
	screen.getAllByRole('radio').filter((row) => row.getAttribute('tabindex') === '0');

describe('RadioGroup', () => {
	it('selects by value and reports it through onValueChange', async () => {
		const onValueChange = vi.fn();
		render(RadioModes, { mode: 'value', initial: 'small', onValueChange });
		const medium = screen.getByRole('radio', { name: 'Medium' });
		await fireEvent.click(medium);
		expect(onValueChange).toHaveBeenLastCalledWith('medium');
		expect(medium.getAttribute('aria-checked')).toBe('true');
		expect(screen.getByRole('radio', { name: 'Small' }).getAttribute('aria-checked')).toBe('false');
		expect(tabStops()).toEqual([medium]);
	});

	it('moves and selects with the arrows, wrapping at the ends', async () => {
		render(RadioModes, { mode: 'value', initial: 'small' });
		const small = screen.getByRole('radio', { name: 'Small' });
		small.focus();
		await fireEvent.keyDown(small, { key: 'ArrowUp' });
		const large = screen.getByRole('radio', { name: 'Large' });
		expect(document.activeElement).toBe(large);
		expect(screen.getByTestId('value').textContent).toBe('large');
		await fireEvent.keyDown(large, { key: 'Home' });
		expect(screen.getByTestId('value').textContent).toBe('small');
	});

	it('renders a hidden primitive radio per row in value mode only', () => {
		const { container, unmount } = render(RadioModes, { mode: 'value', initial: 'small' });
		expect(container.querySelectorAll('[role="radio"][aria-hidden="true"]')).toHaveLength(3);
		unmount();
		const items = render(RadioModes, { mode: 'items' });
		expect(items.container.querySelectorAll('[role="radio"][aria-hidden="true"]')).toHaveLength(0);
	});

	it('keeps the first row tabbable until something is selected', async () => {
		render(RadioModes, { mode: 'items' });
		const [first, second] = screen.getAllByRole('radio');
		expect(tabStops()).toEqual([first]);
		await fireEvent.click(second);
		expect(tabStops()).toEqual([second]);
	});
});
