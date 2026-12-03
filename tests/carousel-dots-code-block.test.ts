// Ours: upstream has no tests for CarouselDots or CodeBlock. These pin what
// registry/default/{carousel-dots,code-block}.tsx promise.
import { render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { CodeBlock } from '#lib/components/ui/code-block/index.js';
import CarouselDotsDemo from './fixtures/carousel-dots/CarouselDotsDemo.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);

describe('CarouselDots', () => {
	it('names each dot and marks the current one', () => {
		render(CarouselDotsDemo, {});
		const dots = screen.getAllByRole('button');
		expect(dots.map((dot) => dot.getAttribute('aria-label'))).toEqual([
			'Go to slide 1',
			'Go to slide 2',
			'Go to slide 3',
		]);
		expect(dots[0].getAttribute('aria-current')).toBe('true');
		expect(dots[1].hasAttribute('aria-current')).toBe(false);
	});

	it('reports a clicked dot and moves the pill there', async () => {
		const onValueChange = vi.fn();
		render(CarouselDotsDemo, { onValueChange });
		await userEvent.click(screen.getByRole('button', { name: 'Go to slide 3' }));
		expect(onValueChange).toHaveBeenCalledWith(2);
		expect(screen.getByRole('button', { name: 'Go to slide 3' }).getAttribute('aria-current')).toBe(
			'true',
		);
	});

	it('shows a full fill without autoplay, and follows a number progress', async () => {
		const { rerender } = render(CarouselDotsDemo, {});
		const fill = () =>
			screen
				.getByRole('button', { name: 'Go to slide 1' })
				.querySelector<HTMLElement>('[aria-hidden="true"]')!;
		// The browser normalizes the calc, so match its percentage only.
		await waitFor(() => expect(fill().style.transform).toMatch(/^translateX\(calc\(0%/));
		await rerender({ progress: 0.5 });
		await waitFor(() => expect(fill().style.transform).toMatch(/^translateX\(calc\(-50%/));
	});

	it.skipIf(isJSDOM)('moves to the next slide when autoplay finishes one', async () => {
		const onValueChange = vi.fn();
		render(CarouselDotsDemo, { autoplay: { duration: 200 }, onValueChange });
		await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(1), { timeout: 2000 });
		expect(onValueChange).toHaveBeenCalledTimes(1);
	});

	it.skipIf(isJSDOM)('holds the fill while paused', async () => {
		const onValueChange = vi.fn();
		render(CarouselDotsDemo, { autoplay: { duration: 100, paused: true }, onValueChange });
		await new Promise((resolve) => setTimeout(resolve, 400));
		expect(onValueChange).not.toHaveBeenCalled();
	});
});

describe('CodeBlock', () => {
	const code = 'one\ntwo\nthree\n';

	it('shows the language and the plain code', () => {
		const { container } = render(CodeBlock, { code, language: 'tsx' });
		expect(container.textContent).toContain('tsx');
		expect(container.querySelector('pre code')?.textContent).toBe(code);
	});

	it('numbers the lines, dropping a final newline', () => {
		const { container } = render(CodeBlock, { code, lineNumbers: true });
		const rows = container.querySelectorAll('pre code > span.flex');
		expect(rows).toHaveLength(3);
		expect(rows[2].textContent).toBe('3three');
	});

	it('renders children in place of the plain code', () => {
		const { container } = render(CodeBlock, {
			code,
			children: createRawSnippet(() => ({ render: () => '<div class="hl">colored</div>' })),
		});
		expect(container.querySelector('.hl')?.textContent).toBe('colored');
		expect(container.querySelector('pre')).toBeNull();
	});

	it('copies the plain code, reports it and calls onCopy', async () => {
		const writeText = vi.fn(() => Promise.resolve());
		const own = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
		Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
		try {
			const onCopy = vi.fn();
			render(CodeBlock, { code, language: 'tsx', onCopy });
			await userEvent.click(screen.getByRole('button', { name: 'Copy code' }));
			expect(writeText).toHaveBeenCalledWith(code);
			await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(1));
			expect(screen.getByRole('status').textContent?.trim()).toBe('Copied');
		} finally {
			if (own) Object.defineProperty(navigator, 'clipboard', own);
			else delete (navigator as { clipboard?: unknown }).clipboard;
		}
	});

	it('floats the copy button without a header', () => {
		render(CodeBlock, { code, hideHeader: true });
		expect(screen.getByRole('button', { name: 'Copy code' }).className).toContain('absolute');
	});
});
