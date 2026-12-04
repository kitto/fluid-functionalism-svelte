// Ours: upstream has no ThinkingSteps test. These cover the open state's rules (a reader's toggle
// over `running` over `defaultOpen`, and `bind:open`), the step statuses, the link guard, `meta`,
// the nested details, the size ladder and the panel's hidden-after-exit.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import Steps from './fixtures/thinking-steps/Steps.svelte';
import BoundSteps from './fixtures/thinking-steps/BoundSteps.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}

beforeEach(() => {
	vi.stubGlobal('ResizeObserver', globalThis.ResizeObserver ?? ResizeObserverStub);
});
afterEach(() => {
	vi.unstubAllGlobals();
});

const header = () => screen.getAllByRole('button', { name: /Thinking|Thought/ })[0];

describe('ThinkingSteps', () => {
	it('starts open with a "Thinking" header, and the header toggles it', async () => {
		render(Steps);
		expect(header().textContent).toContain('Thinking');
		expect(header().getAttribute('aria-expanded')).toBe('true');
		expect(screen.getByTestId('content').textContent).toContain('Searched the web');
		await fireEvent.click(header());
		expect(header().getAttribute('aria-expanded')).toBe('false');
	});

	it('follows `running` until the reader toggles it, then holds their choice', async () => {
		const { rerender } = render(Steps, { running: true, defaultOpen: false });
		expect(header().getAttribute('aria-expanded')).toBe('true');
		// The header shimmers while it runs.
		expect(header().querySelector('.shimmer-text')).not.toBeNull();
		await rerender({ running: false, defaultOpen: false });
		expect(header().getAttribute('aria-expanded')).toBe('false');
		expect(header().querySelector('.shimmer-text')).toBeNull();
		// Opened by hand: a new run, and its end, leave it open.
		await fireEvent.click(header());
		await rerender({ running: true, defaultOpen: false });
		await rerender({ running: false, defaultOpen: false });
		expect(header().getAttribute('aria-expanded')).toBe('true');
	});

	it('writes a toggle back through bind:open and follows the bound value', async () => {
		const onOpenChange = vi.fn();
		render(BoundSteps, { onOpenChange });
		expect(screen.getByTestId('bound').textContent).toBe('true');
		await fireEvent.click(header());
		expect(screen.getByTestId('bound').textContent).toBe('false');
		expect(onOpenChange).toHaveBeenCalledWith(false);
		await fireEvent.click(screen.getByTestId('open-it'));
		expect(header().getAttribute('aria-expanded')).toBe('true');
	});

	it('renders a custom header label with its meta', () => {
		render(Steps, { header: 'Thought' });
		expect(header().textContent).toContain('Thought');
		expect(header().textContent).toContain('12s');
	});

	it('hides a pending step and marks an active, upcoming or failed one', async () => {
		const { rerender } = render(Steps, { status: 'pending' });
		expect(screen.queryByText('Read the docs')).toBeNull();
		await rerender({ status: 'active' });
		const active = screen.getByText(/Read the docs/);
		expect(active.textContent).toBe('Read the docs…');
		expect(active.className).toContain('shimmer-text');
		await rerender({ status: 'upcoming' });
		const upcoming = screen.getByText('Read the docs');
		expect(upcoming.className).toContain('text-muted-foreground');
		expect(upcoming.getAttribute('style')).toContain('"wght" 400');
		await rerender({ status: 'error' });
		expect(screen.getByText('Read the docs').className).toContain('text-destructive');
	});

	it('links web addresses and site paths only', async () => {
		const { rerender } = render(Steps, { href: 'https://example.com/docs' });
		const link = screen.getByRole('link');
		expect(link.getAttribute('href')).toBe('https://example.com/docs');
		expect(link.getAttribute('target')).toBe('_blank');
		expect(link.textContent).toBe('Read the docs (opens in a new tab)');
		await rerender({ href: '/docs/thinking-steps' });
		expect(screen.getByRole('link').getAttribute('href')).toBe('/docs/thinking-steps');
		await rerender({ href: 'javascript:alert(1)' });
		expect(screen.queryByRole('link')).toBeNull();
		await rerender({ href: '//evil.example' });
		expect(screen.queryByRole('link')).toBeNull();
		expect(screen.getByText('Read the docs')).toBeTruthy();
	});

	it('renders a step meta given as a value or a snippet', () => {
		render(Steps);
		expect(screen.getByText('3').className).toContain('tabular-nums');
		expect(screen.getByTestId('meta-snippet').textContent).toBe('0.4s');
	});

	it('opens nested details with their lines', async () => {
		render(Steps);
		const summary = screen.getByRole('button', { name: /Explored 2 files/ });
		expect(summary.getAttribute('aria-expanded')).toBe('false');
		await fireEvent.click(summary);
		expect(summary.getAttribute('aria-expanded')).toBe('true');
		expect(screen.getByText('Read a.ts')).toBeTruthy();
		expect(screen.getByText('Read b.ts')).toBeTruthy();
	});

	it('pins every row to the size it is given', () => {
		render(Steps, { size: 'compact' });
		expect(header().className).toContain('py-1.5');
		const summary = screen.getByRole('button', { name: /Explored 2 files/ });
		expect(summary.className).toContain('py-1');
	});

	it.skipIf(isJSDOM)(
		'hides the panel once its close finishes, and shows it again on open',
		async () => {
			render(Steps);
			const panel = screen.getByTestId('content').parentElement!.parentElement!.parentElement!;
			expect(panel.hidden).toBe(false);
			await fireEvent.click(header());
			// The exit plays first: still shown while the height springs to 0.
			expect(panel.hidden).toBe(false);
			await waitFor(() => expect(panel.hidden).toBe(true), { timeout: 2000 });
			await fireEvent.click(header());
			expect(panel.hidden).toBe(false);
			await waitFor(() => expect(panel.getBoundingClientRect().height).toBeGreaterThan(40), {
				timeout: 2000,
			});
		},
	);
});
