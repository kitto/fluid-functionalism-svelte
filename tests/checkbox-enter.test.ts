// Ported from mickadesign/fluid-functionalism tests/checkbox-enter.test.tsx @ 6c7bfa59
// Svelte: upstream runs these for its Radix and Base UI flavors; the Radix flavor is out of this
// port's scope, so only Base UI's runs.
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import CheckboxEnter from './fixtures/field/CheckboxEnter.svelte';

afterEach(cleanup);

describe('base Checkbox and Enter', () => {
	it('toggles inside a choice card', async () => {
		render(CheckboxEnter, { variant: 'card' });
		const box = screen.getByRole('checkbox', { name: 'GPU workers' });
		expect(box.getAttribute('aria-checked')).toBe('false');
		await fireEvent.keyDown(box, { key: 'Enter' });
		expect(box.getAttribute('aria-checked')).toBe('true');
		await fireEvent.keyDown(box, { key: 'Enter' });
		expect(box.getAttribute('aria-checked')).toBe('false');
	});

	it('leaves Enter alone in a label that is not a card', async () => {
		render(CheckboxEnter, { variant: 'label' });
		const box = screen.getByRole('checkbox', { name: 'Remember me' });
		await fireEvent.keyDown(box, { key: 'Enter' });
		expect(box.getAttribute('aria-checked')).toBe('false');
	});

	it('leaves Enter alone on a plain checkbox', async () => {
		render(CheckboxEnter, { variant: 'plain' });
		const box = screen.getByRole('checkbox', { name: 'Terms' });
		await fireEvent.keyDown(box, { key: 'Enter' });
		expect(box.getAttribute('aria-checked')).toBe('false');
	});
});
