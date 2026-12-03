// Ours: upstream has no Switch test. These pin what registry/base/switch.tsx promises: a whole
// row that toggles once per click, key press or drag past the midpoint, and never flips itself.
import { render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SwitchDemo from './fixtures/switch/SwitchDemo.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);
// jsdom has no pointer capture; the switch captures on every press.
Element.prototype.setPointerCapture ??= () => {};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Switch', () => {
	it('is a switch named by its label', () => {
		render(SwitchDemo);
		const control = screen.getByRole('switch');
		expect(control).toHaveAccessibleName('Notifications');
		expect(control).toHaveAttribute('aria-checked', 'false');
		expect(control).toHaveAttribute('tabindex', '0');
	});

	it('toggles once on a click on the track', async () => {
		const onToggle = vi.fn();
		render(SwitchDemo, { onToggle });
		await userEvent.click(screen.getByRole('switch'));
		expect(onToggle).toHaveBeenCalledTimes(1);
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
	});

	it('toggles once on a click on the label', async () => {
		const onToggle = vi.fn();
		render(SwitchDemo, { onToggle });
		await userEvent.click(screen.getByText('Notifications'));
		expect(onToggle).toHaveBeenCalledTimes(1);
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
	});

	it('toggles once on Space', async () => {
		const onToggle = vi.fn();
		render(SwitchDemo, { onToggle });
		screen.getByRole('switch').focus();
		await userEvent.keyboard(' ');
		expect(onToggle).toHaveBeenCalledTimes(1);
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
	});

	it('leaves `checked` to the parent', async () => {
		const onToggle = vi.fn();
		render(SwitchDemo, { onToggle, follow: false });
		await userEvent.click(screen.getByRole('switch'));
		await userEvent.click(screen.getByText('Notifications'));
		expect(onToggle).toHaveBeenCalledTimes(2);
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
	});

	it('does nothing while disabled', async () => {
		const onToggle = vi.fn();
		render(SwitchDemo, { onToggle, disabled: true });
		screen.getByRole('switch').click();
		screen.getByText('Notifications').click();
		expect(onToggle).not.toHaveBeenCalled();
		expect(screen.getByTestId('row').className).toContain('opacity-50 pointer-events-none');
	});

	it('brightens the label when on', async () => {
		render(SwitchDemo, { initial: true });
		expect(screen.getByText('Notifications').className).toContain('text-foreground');
		await userEvent.click(screen.getByRole('switch'));
		expect(screen.getByText('Notifications').className).toContain('text-muted-foreground');
	});
});

describe.skipIf(isJSDOM)('Switch thumb', () => {
	const thumbOf = () => screen.getByRole('switch').querySelector('span')!;
	// Read from the inline style Motion writes: the tests load no Tailwind, so the thumb is not
	// laid out as the block it is on the site.
	const thumbX = () => new DOMMatrix(thumbOf().style.transform).m41;
	const thumbWidth = () => parseFloat(thumbOf().style.width);

	it('mounts at its resting spot without sliding', () => {
		render(SwitchDemo, { initial: true });
		// 34 - 16 - 2 * 2 = 14 of travel, from 2.
		expect(thumbX()).toBe(16);
		expect(thumbWidth()).toBe(16);
	});

	it('springs across when toggled', async () => {
		render(SwitchDemo);
		expect(thumbX()).toBe(2);
		screen.getByRole('switch').click();
		// Its right edge comes to rest 2px inside the track's: 16 + 16, or 14 + 18 where the
		// runner's real pointer happens to sit over the row and stretches the thumb into a pill.
		await waitFor(
			() => {
				expect(thumbX() + thumbWidth()).toBeCloseTo(32, 0);
				expect(Math.min(Math.abs(thumbX() - 14), Math.abs(thumbX() - 16))).toBeLessThan(0.5);
			},
			{ timeout: 2000 },
		);
	});

	// Drags a mouse across the row by `dx` px from the track's middle.
	async function drag(dx: number) {
		const row = screen.getByTestId('row');
		const box = screen.getByRole('switch').getBoundingClientRect();
		const y = box.top + box.height / 2;
		const x = box.left + box.width / 2;
		const init = { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientY: y };
		row.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: x }));
		for (let step = 1; step <= 4; step++)
			row.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: x + (dx * step) / 4 }));
		row.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: x + dx }));
		// The release's own click, which a drag must swallow.
		row.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x + dx, clientY: y }));
		await wait(50);
	}

	it('toggles once on a drag past the midpoint', async () => {
		const onToggle = vi.fn();
		render(SwitchDemo, { onToggle });
		await drag(20);
		expect(onToggle).toHaveBeenCalledTimes(1);
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
	});

	it('springs home without toggling on a drag that stays on its side', async () => {
		const onToggle = vi.fn();
		render(SwitchDemo, { onToggle });
		await drag(-20);
		expect(onToggle).not.toHaveBeenCalled();
		await waitFor(() => expect(thumbX()).toBeCloseTo(2, 0), { timeout: 2000 });
	});

	it('stretches the thumb into a pill on hover', async () => {
		render(SwitchDemo);
		screen
			.getByTestId('row')
			.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await waitFor(() => expect(thumbWidth()).toBeCloseTo(18, 0), { timeout: 2000 });
	});
});
