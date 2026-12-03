// Ours: upstream has no tests for Badge, ThinkingIndicator or InputGroup. These pin what
// registry/default/{badge,thinking-indicator,input-group}.tsx promise.
import { render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { Badge } from '#lib/components/ui/badge/index.js';
import { ThinkingIndicator } from '#lib/components/ui/thinking-indicator/index.js';
import InputGroupDemo from './fixtures/input-group/InputGroupDemo.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);
const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

describe('Badge', () => {
	it('tints a solid badge and draws no dot', () => {
		const { container } = render(Badge, { color: 'blue', children: text('History') });
		const badge = container.firstElementChild as HTMLElement;
		expect(badge.getAttribute('style')).toContain('color-mix(in srgb, #3b82f6 15%');
		expect(badge.querySelector('.rounded-full')).toBeNull();
		expect(badge.textContent?.trim()).toBe('History');
	});

	it('takes the neutral fill for gray', () => {
		const { container } = render(Badge, { children: text('Pending') });
		const badge = container.firstElementChild as HTMLElement;
		expect(badge.getAttribute('style')).toContain('background-color: var(--accent)');
	});

	it('draws a full-strength dot for dot and ghost, sized by step', () => {
		const { container, rerender } = render(Badge, {
			variant: 'dot',
			color: 'rose',
			children: text('Poetry'),
		});
		let dot = container.querySelector<HTMLElement>('.rounded-full')!;
		expect(dot.style.width).toBe('7px');
		expect(dot.style.backgroundColor).toBe('rgb(244, 63, 94)');
		rerender({ variant: 'ghost', color: 'gray', size: 'sm', children: text('Poetry') });
		dot = container.querySelector<HTMLElement>('.rounded-full')!;
		expect(dot.style.width).toBe('6px');
		expect(dot.style.backgroundColor).toBe('var(--muted-foreground)');
	});

	it("keeps the caller's style after its own", () => {
		const { container } = render(Badge, {
			color: 'green',
			style: 'margin-left: 4px;',
			children: text('Ok'),
		});
		const style = (container.firstElementChild as HTMLElement).getAttribute('style')!;
		expect(style.indexOf('margin-left')).toBeGreaterThan(style.indexOf('background-color'));
	});
});

describe('ThinkingIndicator', () => {
	it('announces once, and hides the cycling words', () => {
		render(ThinkingIndicator, {});
		const status = screen.getByRole('status');
		expect(status.querySelector('.sr-only')?.textContent).toBe('Thinking…');
		expect(status.querySelector('span[aria-hidden="true"]')).not.toBeNull();
	});

	it('drops the glyph with showIcon false', () => {
		render(ThinkingIndicator, { showIcon: false });
		expect(screen.getByRole('status').querySelector('svg')).toBeNull();
	});

	it.skipIf(isJSDOM)('morphs the glyph through its path attribute', async () => {
		render(ThinkingIndicator, {});
		const path = screen.getByRole('status').querySelector('svg path')!;
		const first = path.getAttribute('d');
		await waitFor(() => expect(path.getAttribute('d')).not.toBe(first), { timeout: 2000 });
	});

	it('moves to the next word every 4 seconds', async () => {
		vi.useFakeTimers();
		try {
			render(ThinkingIndicator, {});
			const cell = screen.getByRole('status').querySelector('span[aria-hidden="true"]')!;
			expect(cell.lastElementChild?.textContent?.trim()).toBe('Thinking');
			await vi.advanceTimersByTimeAsync(4000);
			expect(cell.textContent).toContain('Moonwalking');
		} finally {
			vi.useRealTimers();
		}
	});
});

describe('InputGroup', () => {
	it('labels each input through the field', () => {
		render(InputGroupDemo, {});
		expect(screen.getByLabelText(/Name/).getAttribute('placeholder')).toBe('Your name');
		expect(screen.getByLabelText(/Email/).getAttribute('placeholder')).toBe('you@example.com');
	});

	it('binds the typed value and reports it', async () => {
		const onChange = vi.fn();
		render(InputGroupDemo, { onChange });
		await userEvent.type(screen.getByLabelText(/Email/), 'a@b');
		expect(onChange).toHaveBeenLastCalledWith('a@b');
		expect(screen.getByTestId('bound').textContent).toBe('a@b');
	});

	it('marks the input invalid and describes it with the error', () => {
		render(InputGroupDemo, { error: 'Please enter a valid email address.' });
		const input = screen.getByLabelText(/Email/);
		expect(input.getAttribute('aria-invalid')).toBe('true');
		const describedBy = input.getAttribute('aria-describedby')!;
		expect(document.getElementById(describedBy)?.textContent).toContain(
			'Please enter a valid email address.',
		);
	});

	it('keeps a hidden label as the accessible name', () => {
		render(InputGroupDemo, { labelHidden: true });
		const input = screen.getByLabelText(/Email/);
		const label = document.querySelector(`label[for="${input.id}"]`)!;
		expect(label.className).toContain('sr-only');
	});
});
