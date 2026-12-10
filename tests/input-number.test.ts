// Ported from mickadesign/fluid-functionalism tests/input-number.test.tsx @ d26eb157
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import InputStepper from './fixtures/field/InputStepper.svelte';

afterEach(cleanup);

describe('Input type=number stepper', () => {
	// Svelte: a bound value stands in for upstream's controlled value and onChange.
	it('steps a bound value through its input event', async () => {
		render(InputStepper, { initial: '1' });
		const input = screen.getByLabelText('Seats') as HTMLInputElement;
		await fireEvent.click(screen.getByLabelText('Increase'));
		expect(input.value).toBe('2');
		await fireEvent.click(screen.getByLabelText('Decrease'));
		await fireEvent.click(screen.getByLabelText('Decrease'));
		expect(input.value).toBe('1');
	});

	it('respects max', async () => {
		render(InputStepper, { initial: '3' });
		await fireEvent.click(screen.getByLabelText('Increase'));
		expect((screen.getByLabelText('Seats') as HTMLInputElement).value).toBe('3');
	});

	it('steps by 1 when step is any', async () => {
		render(InputStepper, { initial: '0.5', step: 'any', max: 2, label: 'Ratio', min: null });
		const input = screen.getByLabelText('Ratio') as HTMLInputElement;
		await fireEvent.click(screen.getByLabelText('Increase'));
		expect(input.value).toBe('1.5');
		await fireEvent.click(screen.getByLabelText('Increase'));
		expect(input.value).toBe('2');
	});

	it('keeps its buttons out of the tab order', () => {
		render(InputStepper);
		for (const name of ['Increase', 'Decrease']) {
			expect(screen.getByLabelText(name).getAttribute('tabindex')).toBe('-1');
		}
	});
});
