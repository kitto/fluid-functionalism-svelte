// Ported from mickadesign/fluid-functionalism tests/input-message-files.test.tsx @ d26eb157
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import type { QueuedMessage } from '#lib/components/ui/input-message/index.js';
import Composer from './fixtures/input-message/Composer.svelte';
import Queueing from './fixtures/input-message/Queueing.svelte';

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};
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

const txt = () => new File(['x'], 'notes.txt', { type: 'text/plain' });
const png = () => new File(['x'], 'a.png', { type: 'image/png' });
const pdf = () => new File(['x'], 'Report.PDF', { type: 'application/pdf' });

describe('InputMessage accept filter', () => {
	const rows: [string, string | undefined, () => File, boolean][] = [
		['empty accept takes text/plain', '', txt, true],
		['*/* takes text/plain', '*/*', txt, true],
		['image/* takes png', 'image/*', png, true],
		['image/* rejects text/plain', 'image/*', txt, false],
		['.pdf takes Report.PDF', '.pdf', pdf, true],
		['default rejects text/plain', undefined, txt, false],
		['default takes png', undefined, png, true],
	];

	it.each(rows)('%s', async (_name, accept, make, accepted) => {
		const onFilesChange = vi.fn();
		const { container } = render(Composer, {
			onFilesChange,
			...(accept === undefined ? {} : { accept }),
		});
		const input = container.querySelector('input[type="file"]') as HTMLInputElement;
		expect(input).not.toBeNull();
		const file = make();
		Object.defineProperty(input, 'files', { configurable: true, value: [file] });
		await fireEvent.change(input);
		if (accepted) {
			// oxlint-disable-next-line vitest/no-conditional-expect -- as upstream
			expect(onFilesChange).toHaveBeenCalled();
			// oxlint-disable-next-line vitest/no-conditional-expect -- as upstream
			expect(onFilesChange.mock.calls[0][0]).toContain(file);
		} else {
			// oxlint-disable-next-line vitest/no-conditional-expect -- as upstream
			expect(onFilesChange).not.toHaveBeenCalled();
		}
	});
});

describe('InputMessage queue ids', () => {
	it('queues without crypto.randomUUID and mints distinct ids', async () => {
		vi.stubGlobal('crypto', {});
		const queues: QueuedMessage[][] = [];

		const { container } = render(Queueing, { onQueue: (next) => queues.push(next) });
		const textarea = container.querySelector('textarea') as HTMLTextAreaElement;

		await fireEvent.input(textarea, { target: { value: 'first' } });
		await fireEvent.keyDown(textarea, { key: 'Enter' });
		expect(queues).toHaveLength(1);
		expect(queues[0]).toHaveLength(1);
		expect(queues[0][0].text).toBe('first');
		expect(queues[0][0].id).toBeTruthy();

		await fireEvent.input(textarea, { target: { value: 'second' } });
		await fireEvent.keyDown(textarea, { key: 'Enter' });
		expect(queues).toHaveLength(2);
		expect(queues[1]).toHaveLength(2);
		expect(queues[1][1].text).toBe('second');
		expect(queues[1][1].id).not.toBe(queues[1][0].id);
	});
});
