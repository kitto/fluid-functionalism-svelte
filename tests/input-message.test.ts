// Ours: upstream's tests cover the accept filter, queue ids, the remove badge and the textarea
// class. These pin the rest of what registry/default/input-message.tsx promises, where the port
// had to rebuild React behavior: the queue's auto-dispatch edge, suggestions and the Tab ghost
// driven from the textarea, readline history, and the keyboard on queued rows.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import Harness from './fixtures/input-message/Harness.svelte';
import type { InputMessageProps } from '#lib/components/ui/input-message/index.js';

type Status = InputMessageProps['status'];

afterEach(cleanup);

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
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

const queued = (...texts: string[]) => texts.map((text, i) => ({ id: `q${i}`, text, files: [] }));
const setup = (props: Record<string, unknown> = {}) => {
	const controls: { setStatus?: (s: Status) => void; sent: [string, string | undefined][] } = {
		sent: [],
	};
	const view = render(Harness, { controls, ...props });
	const textarea = view.container.querySelector('textarea')!;
	const queue = () => view.getByTestId('queue').textContent;
	return { ...view, controls, textarea, queue };
};

describe('InputMessage queue', () => {
	it('sends the head of the queue when a reply ends, with its queued id', () => {
		const { controls, queue } = setup({
			initialStatus: 'streaming',
			initialQueue: queued('a', 'b'),
		});
		controls.setStatus!('idle');
		flushSync();
		expect(controls.sent).toEqual([['a', 'q0']]);
		expect(queue()).toBe('b');
	});

	it('holds the queue on error and releases it once the error clears', () => {
		const { controls, queue } = setup({ initialStatus: 'streaming', initialQueue: queued('a') });
		controls.setStatus!('error');
		flushSync();
		expect(controls.sent).toEqual([]);
		controls.setStatus!('ready');
		flushSync();
		expect(controls.sent).toEqual([['a', 'q0']]);
		expect(queue()).toBe('');
	});

	it('queues a draft while streaming and sends it directly when idle', async () => {
		const { controls, textarea, queue, getByRole } = setup({ initialStatus: 'streaming' });
		await fireEvent.input(textarea, { target: { value: 'later' } });
		expect(getByRole('button', { name: 'Queue message' })).toBeTruthy();
		await fireEvent.keyDown(textarea, { key: 'Enter' });
		expect(queue()).toBe('later');
		expect(textarea.value).toBe('');
		controls.setStatus!('idle');
		flushSync();
		expect(controls.sent.map(([text]) => text)).toEqual(['later']);
		await fireEvent.input(textarea, { target: { value: 'now' } });
		await fireEvent.keyDown(textarea, { key: 'Enter' });
		expect(controls.sent.at(-1)).toEqual(['now', undefined]);
	});

	it('edits, removes and moves a queued row from the keyboard', async () => {
		const { getByRole, queue, textarea } = setup({
			initialStatus: 'streaming',
			initialQueue: queued('a', 'b', 'c'),
		});
		const row = (n: number, text: string) =>
			getByRole('listitem', {
				name: `Queued message ${n} of ${queue().split('|').length}: ${text}`,
			});
		await fireEvent.keyDown(row(1, 'a'), { key: 'ArrowDown', altKey: true });
		expect(queue()).toBe('b|a|c');
		await fireEvent.keyDown(row(3, 'c'), { key: 'Delete' });
		expect(queue()).toBe('b|a');
		await fireEvent.keyDown(row(2, 'a'), { key: 'F2' });
		expect(queue()).toBe('b');
		expect(textarea.value).toBe('a');
	});
});

describe('InputMessage suggestions', () => {
	it('walks the list with the arrows and fills the highlighted prompt on Enter', async () => {
		const { textarea, controls } = setup({ suggestions: ['One', 'Two'] });
		await fireEvent.keyDown(textarea, { key: 'ArrowDown' });
		await fireEvent.keyDown(textarea, { key: 'ArrowDown' });
		await waitFor(() => expect(textarea.getAttribute('aria-activedescendant')).toMatch(/-1$/));
		await fireEvent.keyDown(textarea, { key: 'ArrowUp' });
		expect(textarea.getAttribute('aria-activedescendant')).toMatch(/-0$/);
		await fireEvent.keyDown(textarea, { key: 'Enter' });
		expect(textarea.value).toBe('One');
		expect(controls.sent).toEqual([]);
	});

	it('fills the ghost prompt on Tab, and lets Shift+Tab through', async () => {
		const { textarea, container } = setup({ placeholderSuggestion: 'Try me' });
		expect(container.textContent).toContain('Try me');
		const shiftTab = await fireEvent.keyDown(textarea, { key: 'Tab', shiftKey: true });
		expect(shiftTab).toBe(true);
		await fireEvent.keyDown(textarea, { key: 'Tab' });
		expect(textarea.value).toBe('Try me');
	});
});

describe('InputMessage history', () => {
	it('recalls sent messages with ArrowUp and walks back to the draft', async () => {
		const { textarea } = setup({ history: ['first', 'second'] });
		await fireEvent.input(textarea, { target: { value: 'draft' } });
		textarea.setSelectionRange(0, 0);
		await fireEvent.keyDown(textarea, { key: 'ArrowUp' });
		expect(textarea.value).toBe('second');
		textarea.setSelectionRange(0, 0);
		await fireEvent.keyDown(textarea, { key: 'ArrowUp' });
		expect(textarea.value).toBe('first');
		textarea.setSelectionRange(5, 5);
		await fireEvent.keyDown(textarea, { key: 'ArrowDown' });
		await fireEvent.keyDown(textarea, { key: 'ArrowDown' });
		expect(textarea.value).toBe('draft');
	});
});
