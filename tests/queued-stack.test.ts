// Ours: upstream has no tests for registry/blocks/queued-stack.tsx (its preset test covers the
// playground, not in version 1). These pin what the block promises: the pile and its peeks, the
// gutter count, edit and remove, hover fanning out, drag to reorder and the enqueue recoil.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import Stack from './fixtures/queued-stack/Stack.svelte';

afterEach(cleanup);

const isJSDOM = /jsdom/.test(navigator.userAgent);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

window.matchMedia ??= ((query: string) =>
	({
		matches: false,
		media: query,
		onchange: null,
		addEventListener: () => {},
		removeEventListener: () => {},
		addListener: () => {},
		removeListener: () => {},
		dispatchEvent: () => false,
	}) as MediaQueryList) as typeof window.matchMedia;

const queued = (...texts: string[]) =>
	texts.map((text, i) => ({ id: `q${i}`, text, files: [] as File[] }));
const cards = (container: HTMLElement) =>
	Array.from(container.querySelectorAll<HTMLElement>('[class*="group/qm"]'));

describe('QueuedStack', () => {
	it('renders nothing while the queue is empty', () => {
		const { container } = render(Stack, { initialQueue: [] });
		expect(cards(container)).toHaveLength(0);
		expect(container.querySelector('.absolute.inset-x-0')).toBeNull();
	});

	it('stacks one card per message, the head in front', () => {
		const { container } = render(Stack, { initialQueue: queued('a', 'b', 'c') });
		const all = cards(container);
		expect(all.map((c) => c.textContent?.trim())).toEqual(['a', 'b', 'c']);
		expect(all.map((c) => c.style.zIndex)).toEqual(['100', '99', '98']);
		expect(all[0].style.height).toBe('44px');
	});

	it('shows the total count beside the arrow only once cards overflow the peeks', () => {
		const { container } = render(Stack, { initialQueue: queued('a', 'b', 'c') });
		const gutter = () => container.querySelector('.justify-end.pr-1')!;
		expect(gutter().textContent?.trim()).toBe('');
		cleanup();
		const four = render(Stack, { initialQueue: queued('a', 'b', 'c', 'd') });
		expect(four.container.querySelector('.justify-end.pr-1')!.textContent?.trim()).toBe('4');
	});

	it('edits from the pencil and from a double-click, and removes from ×', async () => {
		const log: string[] = [];
		const { container } = render(Stack, { initialQueue: queued('a', 'b', 'c'), log });
		await fireEvent.click(screen.getByRole('button', { name: 'Edit queued message: a' }));
		await fireEvent.dblClick(cards(container).find((c) => c.textContent?.trim() === 'b')!);
		await fireEvent.click(screen.getByRole('button', { name: 'Remove queued message: c' }));
		expect(log).toEqual(['edit q0', 'edit q1', 'remove q2']);
	});

	it.skipIf(isJSDOM)('labels a files-only card with its attachment count', () => {
		const file = new File(['x'], 'notes.txt', { type: 'text/plain' });
		const { container } = render(Stack, {
			initialQueue: [{ id: 'f', text: '', files: [file, file] }],
		});
		expect(cards(container)[0].textContent).toContain('2 attachments');
	});
});

describe.skipIf(isJSDOM)('QueuedStack motion', () => {
	it('peeks the cards behind the head, and fans them into slots on hover', async () => {
		const { container } = render(Stack, { initialQueue: queued('a', 'b', 'c', 'd') });
		await wait(400);
		const tops = () => cards(container).map((c) => Math.round(c.getBoundingClientRect().top));
		const front = cards(container)[0].getBoundingClientRect().top;
		// Collapsed: 12px peeks scaled 5% per step about the bottom edge; the 4th is hidden.
		const peeks = cards(container).map((c) => c.getBoundingClientRect().top - front);
		expect(peeks[1]).toBeCloseTo(44 - 12 - 44 * 0.95, 1);
		expect(peeks[2]).toBeCloseTo(44 - 24 - 44 * 0.9, 1);
		expect(getComputedStyle(cards(container)[3]).opacity).toBe('0');
		container
			.querySelector<HTMLElement>('.absolute.inset-x-0')!
			.dispatchEvent(new MouseEvent('mouseenter'));
		await wait(400);
		expect(tops()).toEqual([0, -52, -104, -156].map((dy) => Math.round(front + dy)));
	});

	it('reorders the hovered stack by dragging a card to another slot', async () => {
		const log: string[] = [];
		const { container } = render(Stack, { initialQueue: queued('a', 'b', 'c'), log });
		const stack = container.querySelector<HTMLElement>('.absolute.inset-x-0')!;
		stack.dispatchEvent(new MouseEvent('mouseenter'));
		await wait(400);
		const head = cards(container)[0];
		const y = head.getBoundingClientRect().top + 22;
		const init = { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: 200 };
		head.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientY: y }));
		flushSync();
		for (let i = 1; i <= 12; i++) {
			window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientY: y - i * 6 }));
			await wait(16);
		}
		expect(head.style.zIndex).toBe('200');
		window.dispatchEvent(new PointerEvent('pointerup', { ...init, clientY: y - 72 }));
		await wait(50);
		expect(log.at(-1)).toBe('reorder q1,q0,q2');
		expect(screen.getByTestId('order').textContent).toBe('q1,q0,q2');
	});

	it('recoils the pile when a message lands behind it', async () => {
		const controls: { add?: (item: { id: string; text: string; files: File[] }) => void } = {};
		const { container } = render(Stack, { initialQueue: queued('a', 'b', 'c'), controls });
		await wait(400);
		controls.add!({ id: 'q3', text: 'd', files: [] });
		flushSync();
		const layer = cards(container)[0].parentElement!;
		await wait(30);
		expect(new DOMMatrixReadOnly(getComputedStyle(layer).transform).m42).toBeLessThan(0);
		await wait(800);
		expect(new DOMMatrixReadOnly(getComputedStyle(layer).transform).m42).toBeCloseTo(0, 1);
	});
});
