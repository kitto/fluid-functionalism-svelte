// Ours: upstream's only Combobox tests are combobox-unknown-values and the ui-polish floor. These
// pin the rest of what registry/base/combobox.tsx promises: the create row, hideSelected's
// all-selected message, the chips, and (Svelte) a bound value.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import Bound from './fixtures/combobox/Bound.svelte';
import Creatable from './fixtures/combobox/Creatable.svelte';

afterEach(cleanup);

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};

async function open() {
	const input = screen.getByRole('combobox');
	input.focus();
	await fireEvent.keyDown(input, { key: 'ArrowDown' });
	await tick();
	return input as HTMLInputElement;
}

describe('Combobox', () => {
	it.each([
		['undefined', undefined],
		['empty', ''],
	])('writes a pick back to a bound value that starts %s', async (_label, initial) => {
		render(Bound, { initial });
		await open();
		await fireEvent.click(await screen.findByRole('option', { name: 'Astro' }));
		await tick();
		expect(screen.getByTestId('bound').textContent).toBe('astro');
		expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('Astro');
	});

	it('offers a create row last while no label matches, and selects what onCreate returns', async () => {
		render(Creatable, {});
		const input = await open();
		await fireEvent.input(input, { target: { value: 'Gamma' } });
		await tick();
		const create = await screen.findByRole('option', { name: 'Create “Gamma”' });
		expect(screen.getAllByRole('option').at(-1)).toBe(create);
		await fireEvent.click(create);
		await tick();
		expect(screen.getByTestId('bound').textContent).toBe('gamma');
		expect(screen.getByLabelText('Remove Gamma')).toBeTruthy();
	});

	it('offers no create row for an exact label', async () => {
		render(Creatable, {});
		const input = await open();
		await fireEvent.input(input, { target: { value: 'alpha' } });
		await tick();
		expect(screen.getAllByRole('option').map((o) => o.textContent?.trim())).toEqual(['Alpha']);
	});

	it('draws one chip per value, and its ✕ removes it', async () => {
		render(Creatable, { initial: ['a', 'b'] });
		expect(screen.getByLabelText('Alpha')).toBeTruthy();
		await fireEvent.click(screen.getByLabelText('Remove Alpha'));
		await tick();
		expect(screen.getByTestId('bound').textContent).toBe('b');
	});

	it('hideSelected lists only what is left, and says so once nothing is', async () => {
		render(Creatable, { initial: ['a'], hideSelected: true });
		await open();
		expect(screen.getAllByRole('option').map((o) => o.textContent?.trim())).toEqual(['Beta']);
		await fireEvent.click(screen.getByRole('option', { name: 'Beta' }));
		await tick();
		expect(screen.getByTestId('bound').textContent).toBe('a,b');
		expect(await screen.findByText('All added.')).toBeTruthy();
	});
});
