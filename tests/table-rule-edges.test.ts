// Ours: upstream drops Table's measured rule edges whenever it renders with new children, which
// covers rows that change height in place. Svelte has no such render, so Table watches each row's
// size instead. This checks that a row resizing on its own (no row added, removed or moved, the
// table's own size unchanged) moves the rules the fill hides.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import TableRows from './fixtures/table/Rows.svelte';

// Springs don't run in jsdom: the motion attachment hands its onUpdate to the test, as in
// fluid-hover-row-renders.test.ts.
const onUpdates: ((latest: Record<string, number>) => void)[] = [];
vi.mock('#lib/motion/index.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('#lib/motion/index.js')>();
	return {
		...actual,
		motion: (props: () => import('#lib/motion/index.js').MotionProps) => () => {
			const { onUpdate } = props();
			if (typeof onUpdate === 'function') onUpdates.push(onUpdate);
		},
	};
});

/** Every ResizeObserver made, with what it watches, so a test can resize one element. */
const observers: { callback: ResizeObserverCallback; targets: Set<Element> }[] = [];
const resize = (element: Element) =>
	flushSync(() => {
		for (const { callback, targets } of observers) {
			if (targets.has(element)) callback([], {} as ResizeObserver);
		}
	});

let frames: Map<number, FrameRequestCallback>;
let nextFrame: number;
const flushFrames = () =>
	flushSync(() => {
		for (let guard = 0; guard < 10 && frames.size > 0; guard++) {
			const pending = [...frames.values()];
			frames.clear();
			pending.forEach((callback) => callback(0));
		}
	});

beforeEach(() => {
	frames = new Map();
	nextFrame = 0;
	onUpdates.length = 0;
	observers.length = 0;
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
		frames.set(++nextFrame, callback);
		return nextFrame;
	});
	vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
	vi.stubGlobal(
		'ResizeObserver',
		class {
			entry: { callback: ResizeObserverCallback; targets: Set<Element> };
			constructor(callback: ResizeObserverCallback) {
				this.entry = { callback, targets: new Set() };
				observers.push(this.entry);
			}
			observe(element: Element) {
				this.entry.targets.add(element);
			}
			unobserve(element: Element) {
				this.entry.targets.delete(element);
			}
			disconnect() {
				this.entry.targets.clear();
			}
		},
	);
	vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
	vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(36);
	vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(
		function (this: HTMLElement) {
			return Number(this.dataset.top ?? 0);
		},
	);
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
		function (this: HTMLElement) {
			const top = this.dataset.top;
			return top === undefined ? new DOMRect(0, 0, 200, 432) : new DOMRect(0, Number(top), 200, 36);
		},
	);
});
afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('Table', () => {
	it('re-measures its rules when a row resizes in place', () => {
		const { container } = render(TableRows);
		flushFrames();
		const rows = () => Array.from(container.querySelectorAll('tr'));
		const covered = () =>
			rows().flatMap((tr, i) => (tr.hasAttribute('data-under-highlight') ? [i] : []));
		fireEvent.mouseMove(rows()[5].querySelector('td')!);
		flushFrames();
		const frame = onUpdates.at(-1)!;
		flushSync(() => frame({ y: 180, height: 36, opacity: 1 }));
		expect(covered()).toEqual([4, 5]);

		// Row 1's content wraps to a second line: every row below it moves down 36px. The
		// table keeps its size (its content scrolls), and no row comes or goes.
		rows().forEach((tr, i) => {
			if (i >= 2) tr.dataset.top = String(i * 36 + 36);
		});
		resize(rows()[1]);
		// The fill follows row 4, now where row 5 was.
		flushSync(() => frame({ y: 180, height: 36, opacity: 1 }));
		expect(covered()).toEqual([3, 4]);
	});
});
