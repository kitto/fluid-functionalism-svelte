// Ours: upstream's checkbox tests cover Enter in a choice card (checkbox-enter.test.ts). These pin
// the rest of what registry/base/checkbox.tsx promises: it toggles controlled or not, reports
// each toggle, and draws a check or a dash.
import { cleanup, render, screen } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CheckboxBound from './fixtures/checkbox/CheckboxBound.svelte';
import CheckboxUnsetBound from './fixtures/checkbox/CheckboxUnsetBound.svelte';

afterEach(cleanup);

const path = (box: HTMLElement) => box.querySelector('svg path')?.getAttribute('d') ?? null;

describe('Checkbox', () => {
	it('toggles a bound value and reports it', async () => {
		const onCheckedChange = vi.fn();
		render(CheckboxBound, { onCheckedChange });
		const box = screen.getByRole('checkbox', { name: 'Bound' });
		await userEvent.click(box);
		expect(box).toHaveAttribute('aria-checked', 'true');
		expect(screen.getByTestId('state').textContent).toBe('true');
		expect(onCheckedChange).toHaveBeenLastCalledWith(true);
		await userEvent.keyboard(' ');
		expect(box).toHaveAttribute('aria-checked', 'false');
		expect(screen.getByTestId('state').textContent).toBe('false');
	});

	it('hands every toggle to a bound value that starts unset', async () => {
		render(CheckboxUnsetBound);
		const box = screen.getByRole('checkbox', { name: 'Unset' });
		expect(screen.getByTestId('state').textContent).toBe('undefined');
		await userEvent.click(box);
		expect(box).toHaveAttribute('aria-checked', 'true');
		expect(screen.getByTestId('state').textContent).toBe('true');
		await userEvent.click(box);
		expect(box).toHaveAttribute('aria-checked', 'false');
		expect(screen.getByTestId('state').textContent).toBe('false');
	});

	it('toggles on its own without a bound value', async () => {
		render(CheckboxBound);
		const box = screen.getByRole('checkbox', { name: 'Free' });
		expect(box).toHaveAttribute('aria-checked', 'true');
		await userEvent.click(box);
		expect(box).toHaveAttribute('aria-checked', 'false');
	});

	it('draws a check when checked and nothing when not', async () => {
		render(CheckboxBound, { checked: true });
		const box = screen.getByRole('checkbox', { name: 'Bound' });
		expect(path(box)).toBe('M6 12L10 16L18 8');
		await userEvent.click(box);
		// The retract keeps the check for 40ms.
		await vi.waitFor(() => expect(path(box)).toBeNull());
	});

	it('draws a dash when indeterminate, and a click reports true', async () => {
		const onCheckedChange = vi.fn();
		render(CheckboxBound, { indeterminate: true, onCheckedChange });
		const box = screen.getByRole('checkbox', { name: 'Bound' });
		expect(path(box)).toBe('M7 12H17');
		await userEvent.click(box);
		expect(onCheckedChange).toHaveBeenLastCalledWith(true);
	});
});
