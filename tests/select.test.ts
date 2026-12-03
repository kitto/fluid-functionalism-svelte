// Ours: upstream has no Select tests. These pin what registry/base/select.tsx promises: the
// trigger shows an item's label before the popup has ever opened, a pick holds the popup for
// its acknowledgment before closing, and (Svelte) the collecting pass draws nothing.
import { render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SelectDemo from './fixtures/select/SelectDemo.svelte';
import SelectOptions from './fixtures/select/SelectOptions.svelte';
import SelectBound from './fixtures/select/SelectBound.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);

describe.skipIf(isJSDOM)('Select', () => {
	it("shows a controlled value's label before the popup has opened", () => {
		render(SelectDemo, { value: 'banana' });
		expect(screen.getByRole('combobox').textContent).toContain('Banana');
	});

	it("follows a reused item's new value", async () => {
		const { rerender } = render(SelectOptions, {
			value: 'b',
			options: [
				{ value: 'a', label: 'Apple' },
				{ value: 'x', label: 'Banana' },
			],
		});
		expect(screen.getByRole('combobox').textContent).not.toContain('Banana');
		await rerender({
			value: 'b',
			options: [
				{ value: 'a', label: 'Apple' },
				{ value: 'b', label: 'Banana' },
			],
		});
		expect(screen.getByRole('combobox').textContent).toContain('Banana');
	});

	it('shows the placeholder with nothing selected', () => {
		render(SelectDemo, {});
		expect(screen.getByRole('combobox').textContent).toContain('Pick a fruit');
	});

	it('draws no rows, labels or separators outside the popup', () => {
		const { container } = render(SelectDemo, { value: 'banana' });
		expect(screen.queryAllByRole('option')).toHaveLength(0);
		expect(screen.queryAllByRole('separator')).toHaveLength(0);
		expect(container.textContent).not.toContain('Sweet');
		expect(container.textContent).not.toContain('Lemon');
	});

	it('reports a pick, holds the popup for the acknowledgment, then closes', async () => {
		const onValueChange = vi.fn();
		render(SelectDemo, { defaultValue: 'apple', onValueChange });
		const trigger = screen.getByRole('combobox');
		await userEvent.click(trigger);
		const listbox = await screen.findByRole('listbox');
		expect(screen.getAllByRole('separator')).toHaveLength(1);
		expect(screen.getByText('Sweet')).toBeTruthy();
		await userEvent.click(screen.getByRole('option', { name: 'Lemon' }));
		expect(onValueChange).toHaveBeenCalledWith('lemon');
		expect(trigger.textContent).toContain('Lemon');
		// Still open just after the pick: the close waits for selectionAckMs.
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(listbox.isConnected).toBe(true);
		await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'), {
			timeout: 2000,
		});
	});

	// Svelte: `value` is bindable (DIVERGENCES.md, select-base).
	it.each([
		['an empty string', ''],
		['nothing', undefined],
	])('writes a pick back to a bound value that starts as %s', async (_label, initial) => {
		render(SelectBound, { initial });
		await userEvent.click(screen.getByRole('combobox'));
		await screen.findByRole('listbox');
		await userEvent.click(screen.getByRole('option', { name: 'Banana' }));
		expect(screen.getByTestId('bound').textContent).toBe('banana');
		expect(screen.getByRole('combobox').textContent).toContain('Banana');
	});

	it('closes at once on Escape', async () => {
		render(SelectDemo, { value: 'apple' });
		const trigger = screen.getByRole('combobox');
		await userEvent.click(trigger);
		await screen.findByRole('listbox');
		await userEvent.keyboard('{Escape}');
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
	});
});
