// Ported from mickadesign/fluid-functionalism tests/color-picker-sync.test.tsx @ d26eb157
/**
 * A controlled ColorPicker follows its value during the render that brings
 * it, skips its own emitted string coming back, and keeps the hue it holds
 * when the outside value is a gray.
 */
import { tick } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { ColorPicker } from '#lib/components/ui/color-picker/index.js';
import Host from './fixtures/color-picker/Host.svelte';

// Without vitest globals, Testing Library does not clean up between tests.
afterEach(cleanup);

// jsdom has no ResizeObserver; the panel's sliders observe their tracks.
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

const hexField = (container: HTMLElement) =>
	container.querySelector<HTMLInputElement>('input[aria-label="Hex value"]')!;

describe('ColorPicker controlled sync', () => {
	it('shows a value changed from outside', async () => {
		const { container, rerender } = render(ColorPicker, { value: '#ff0000', hideEyedropper: true });
		expect(hexField(container).value).toBe('FF0000');
		await rerender({ value: '#00ff00', hideEyedropper: true });
		expect(hexField(container).value).toBe('00FF00');
	});

	it('keeps the held hue when the outside value is a gray', async () => {
		const { container, rerender } = render(ColorPicker, { value: '#00ff00', hideEyedropper: true });
		// The thumb carries the slider role (Radix Slider).
		// Svelte: the Base UI Slider's thumb is a range input, whose slider role is implicit.
		const hue = () =>
			container
				.querySelector(
					'[aria-label="Hue"] [role="slider"], [role="slider"][aria-label="Hue"], [aria-label="Hue"] input[type="range"]',
				)
				?.getAttribute('aria-valuenow');
		expect(hue()).toBe('120');
		await rerender({ value: '#808080', hideEyedropper: true });
		expect(hexField(container).value).toBe('808080');
		expect(hue()).toBe('120');
	});

	it('does not re-parse its own emitted string', async () => {
		const emitted: string[] = [];
		const { container } = render(Host, { emitted });
		const field = hexField(container);
		await fireEvent.input(field, { target: { value: '123456' } });
		await fireEvent.keyDown(field, { key: 'Enter' });
		await fireEvent.blur(field);
		await tick();
		expect(emitted.at(-1)?.toLowerCase()).toBe('#123456');
		expect(hexField(container).value).toBe('123456');
	});
});
