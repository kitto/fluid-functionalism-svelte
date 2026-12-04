// Ours: upstream has no Slider tests beyond omit and ui-polish; these cover the port's own
// wiring (bind:value, the hidden primitive's keyboard, the steps list, click-to-edit, presses).
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import Bound from './fixtures/slider/Bound.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

const shown = () => JSON.parse(screen.getByTestId('value').textContent ?? 'null');

describe('base Slider', () => {
	it('renders the comfortable engine at the default step and the compact one at compact', () => {
		const { container, unmount } = render(Bound, { initial: 40, label: 'Volume' });
		expect(container.querySelector('.h-8.border')).not.toBeNull();
		unmount();
		const compact = render(Bound, { initial: 40, label: 'Volume', size: 'compact' });
		expect(compact.container.querySelector('.h-8.border')).toBeNull();
		expect(compact.container.textContent).toContain('Volume: 40');
	});

	it('names each range thumb from the label', () => {
		render(Bound, { initial: [20, 60], label: 'Price' });
		const thumbs = screen.getAllByRole('slider');
		expect(thumbs.map((t) => t.getAttribute('aria-label'))).toEqual([
			'Price minimum',
			'Price maximum',
		]);
	});

	it('steps with the arrow keys and writes the bound value', async () => {
		const onChange = vi.fn();
		render(Bound, { initial: 40, label: 'Volume', size: 'compact', onChange });
		const thumb = screen.getByRole('slider');
		await fireEvent.keyDown(thumb, { key: 'ArrowRight' });
		expect(shown()).toBe(41);
		expect(onChange).toHaveBeenLastCalledWith(41);
	});

	it('walks a steps list by index and announces the formatted value', async () => {
		render(Bound, {
			initial: 0.7,
			steps: [0.1, 0.5, 0.7, 1.1, 1.3],
			formatValue: (v: number) => `${v} A`,
		});
		const thumb = screen.getByRole('slider');
		expect(thumb.getAttribute('aria-valuetext')).toBe('0.7 A');
		await fireEvent.keyDown(thumb, { key: 'ArrowRight' });
		expect(shown()).toBe(1.1);
		await fireEvent.keyDown(thumb, { key: 'ArrowLeft' });
		await fireEvent.keyDown(thumb, { key: 'ArrowLeft' });
		expect(shown()).toBe(0.5);
	});

	it('edits the value in place, clamped and snapped; Escape cancels', async () => {
		render(Bound, { initial: 40, size: 'compact', step: 5 });
		const value = () => document.querySelector<HTMLElement>('.cursor-text')!;
		await fireEvent.click(value());
		const input = screen.getByLabelText('Edit slider value') as HTMLInputElement;
		expect(input.value).toBe('40');
		await fireEvent.input(input, { target: { value: '63' } });
		await fireEvent.keyDown(input, { key: 'Enter' });
		expect(shown()).toBe(65);
		expect(value().textContent?.trim()).toBe('65');
		await fireEvent.click(value());
		const again = screen.getByLabelText('Edit slider value') as HTMLInputElement;
		await fireEvent.input(again, { target: { value: '500' } });
		await fireEvent.keyDown(again, { key: 'Escape' });
		expect(shown()).toBe(65);
		expect(screen.queryByLabelText('Edit slider value')).toBeNull();
	});

	it.skipIf(isJSDOM)('jumps to a pressed spot on the compact track', async () => {
		const { container } = render(Bound, { initial: 0, size: 'compact', showValue: false });
		const track = container.querySelector<HTMLElement>('.cursor-ew-resize.py-2')!;
		const rect = track.getBoundingClientRect();
		// Thumb centres run from 10px in to 10px short of the end; 3/4 of that travel is 75.
		const x = rect.left + 10 + (rect.width - 20) * 0.75;
		await fireEvent.pointerDown(track, {
			clientX: x,
			clientY: rect.top + 10,
			button: 0,
			pointerType: 'mouse',
			pointerId: 1,
		});
		await fireEvent.pointerUp(track, { pointerId: 1 });
		expect(shown()).toBe(75);
	});

	it.skipIf(isJSDOM)('snaps a press on the default row to the nearest pip', async () => {
		const { container } = render(Bound, { initial: 2, min: 0, max: 4, label: 'Roundness' });
		const row = container.querySelector<HTMLElement>('.h-8.border')!;
		const rect = row.getBoundingClientRect();
		await fireEvent.pointerDown(row, {
			clientX: rect.left + rect.width * 0.95,
			clientY: rect.top + 10,
			button: 0,
			pointerType: 'mouse',
			pointerId: 1,
		});
		await fireEvent.pointerUp(row, { pointerId: 1 });
		expect(shown()).toBe(4);
	});
});
