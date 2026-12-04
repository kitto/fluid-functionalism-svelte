// Ours: upstream has no InputCopy test. These pin what registry/default/input-copy.tsx promises:
// the row copies its value (the async Clipboard API, then an execCommand fallback), the
// button's name follows the result for 2000ms, a visible label joins the name, a failed copy
// says so and skips onCopy, and a disabled field copies nothing.
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InputCopy } from '#lib/components/ui/input-copy/index.js';

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

let writeText: ReturnType<typeof vi.fn>;

beforeEach(() => {
	writeText = vi.fn().mockResolvedValue(undefined);
	Object.defineProperty(navigator, 'clipboard', {
		configurable: true,
		value: { writeText },
	});
});

afterEach(() => {
	cleanup();
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe('InputCopy', () => {
	for (const variant of ['icon', 'button'] as const) {
		it(`copies the value and names the result for 2000ms (${variant})`, async () => {
			const onCopy = vi.fn();
			const view = render(InputCopy, { value: 'pnpm dlx shadcn add', onCopy, variant });
			const button = view.getByRole('button', { name: 'Copy to clipboard' });
			await fireEvent.click(button);
			await waitFor(() => expect(button.getAttribute('aria-label')).toBe('Copied'));
			expect(writeText).toHaveBeenCalledWith('pnpm dlx shadcn add');
			expect(onCopy).toHaveBeenCalledTimes(1);
			await waitFor(() => expect(button.getAttribute('aria-label')).toBe('Copy to clipboard'), {
				timeout: 3000,
			});
		});
	}

	it('shows Copied in the button variant once the copy icon has left', async () => {
		const view = render(InputCopy, { value: 'abc', variant: 'button' });
		await fireEvent.click(view.getByRole('button'));
		// The label cell keeps an invisible "Copied" for its width; read the visible one.
		const shownLabel = () =>
			view.getByRole('button').querySelector('.inline-grid > :not([aria-hidden])')?.textContent;
		expect(shownLabel()).toBe('Copy');
		await waitFor(() => expect(shownLabel()).toBe('Copied'), { timeout: 2000 });
	});

	it('names the button with the visible label', () => {
		const view = render(InputCopy, { value: 'sk-123', label: 'API key' });
		expect(view.getByRole('button', { name: 'Copy API key' })).toBeTruthy();
	});

	it('falls back to execCommand, and says so when that fails too', async () => {
		writeText.mockRejectedValue(new Error('denied'));
		const exec = vi.fn().mockReturnValue(false);
		Object.defineProperty(document, 'execCommand', { configurable: true, value: exec });
		const onCopy = vi.fn();
		const view = render(InputCopy, { value: 'abc', onCopy });
		const button = view.getByRole('button');
		await fireEvent.click(button);
		await waitFor(() => expect(button.getAttribute('aria-label')).toBe('Copy failed'));
		expect(exec).toHaveBeenCalledWith('copy');
		expect(onCopy).not.toHaveBeenCalled();
		exec.mockReturnValue(true);
		await fireEvent.click(button);
		await waitFor(() => expect(button.getAttribute('aria-label')).toBe('Copied'));
		expect(onCopy).toHaveBeenCalledTimes(1);
	});

	it('copies nothing while disabled', async () => {
		const onCopy = vi.fn();
		const view = render(InputCopy, { value: 'abc', onCopy, disabled: true });
		const button = view.getByRole('button') as HTMLButtonElement;
		expect(button.disabled).toBe(true);
		await fireEvent.click(button);
		expect(writeText).not.toHaveBeenCalled();
		expect(onCopy).not.toHaveBeenCalled();
	});
});
