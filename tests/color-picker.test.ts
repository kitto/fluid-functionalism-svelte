// Ours: upstream's only ColorPicker test is color-picker-sync. These pin the wiring around it:
// the format menu re-emits the color in the picked format and swaps the channel fields, a
// channel field nudges and commits, and the popover's trigger, swatches and bound value.
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { ColorPicker } from '#lib/components/ui/color-picker/index.js';
import Popover from './fixtures/color-picker/Popover.svelte';

afterEach(cleanup);

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

describe('ColorPicker', () => {
	it('re-emits the color in the format picked from the menu', async () => {
		const emitted: string[] = [];
		const { container } = render(ColorPicker, {
			defaultValue: '#ff0000',
			hideEyedropper: true,
			onValueChange: (v: string) => emitted.push(v),
		});
		const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!;
		expect(trigger.textContent).toContain('HEX');
		await userEvent.click(trigger);
		const rgb = await screen.findByRole('menuitemradio', { name: 'RGB' });
		expect(screen.getByRole('menuitemradio', { name: 'HEX' }).getAttribute('aria-checked')).toBe(
			'true',
		);
		await userEvent.click(rgb);
		expect(emitted.at(-1)).toBe('rgb(255, 0, 0)');
		await waitFor(() => expect(trigger.textContent).toContain('RGB'));
		expect(container.querySelector<HTMLInputElement>('input[aria-label="Red"]')?.value).toBe('255');
		expect(container.querySelector('input[aria-label="Hex value"]')).toBeNull();
	});

	it('nudges a channel with the arrow keys and commits it', async () => {
		const emitted: string[] = [];
		const { container } = render(ColorPicker, {
			defaultValue: '#000000',
			defaultFormat: 'rgb',
			hideEyedropper: true,
			onValueChange: (v: string) => emitted.push(v),
		});
		const red = container.querySelector<HTMLInputElement>('input[aria-label="Red"]')!;
		red.focus();
		await userEvent.keyboard('{ArrowUp}');
		expect(emitted.at(-1)).toBe('rgb(1, 0, 0)');
		await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
		expect(emitted.at(-1)).toBe('rgb(11, 0, 0)');
	});
});

describe('ColorPickerPopover', () => {
	it('opens on its trigger, picks a swatch and writes the bound value', async () => {
		const emitted: string[] = [];
		render(Popover, { emitted });
		const trigger = screen.getByRole('button', { name: /Fill/ });
		expect(trigger.textContent).toContain('6B97FF');
		await userEvent.click(trigger);
		const red = await screen.findByRole('button', { name: 'Red' });
		expect(red.getAttribute('aria-pressed')).toBe('false');
		await userEvent.click(red);
		expect(emitted.at(-1)).toBe('#ff3b30');
		expect(screen.getByTestId('color').textContent).toBe('#ff3b30');
		await waitFor(() => expect(red.getAttribute('aria-pressed')).toBe('true'));
		expect(trigger.textContent).toContain('FF3B30');
	});
});
