// Ported from mickadesign/fluid-functionalism tests/message-scroller.test.tsx @ 6c7bfa59
/**
 * MessageScroller's follow state lives in refs and a ResizeObserver, where a
 * regression makes no noise. These pin it with a mocked observer and a
 * viewport whose scroll metrics are set by hand (jsdom lays nothing out):
 * the view follows growth at the end, lets go when the reader scrolls away,
 * and still watches the content after Strict Mode re-runs its effects.
 *
 * Svelte: there is no Strict Mode; that case checks the one live observer watches both. The
 * anchor cases at the end are ours.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { flushSync, tick } from 'svelte';
import Transcript from './fixtures/message-scroller/Transcript.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Every observer built, with what it watches now. */
const observers: MockResizeObserver[] = [];

class MockResizeObserver {
	watched = new Set<Element>();
	constructor(private callback: ResizeObserverCallback) {
		observers.push(this);
	}
	observe(el: Element) {
		this.watched.add(el);
	}
	unobserve(el: Element) {
		this.watched.delete(el);
	}
	disconnect() {
		this.watched.clear();
	}
	fire() {
		if (this.watched.size === 0) return;
		this.callback([], this as unknown as ResizeObserver);
	}
}

const original = globalThis.ResizeObserver;

beforeEach(() => {
	observers.length = 0;
	globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
});

afterEach(() => {
	globalThis.ResizeObserver = original;
});

/** Give the viewport a 100px window onto `scrollHeight` px of content.
 *  Svelte: `scrollTop` is held by hand too, clamped as a browser clamps it, so the browser
 *  project's real layout (a few px of content) doesn't pin it at 0. */
function setMetrics(viewport: HTMLElement, scrollHeight: number) {
	Object.defineProperty(viewport, 'clientHeight', {
		configurable: true,
		value: 100,
	});
	Object.defineProperty(viewport, 'scrollHeight', {
		configurable: true,
		value: scrollHeight,
	});
	let top = viewport.scrollTop;
	Object.defineProperty(viewport, 'scrollTop', {
		configurable: true,
		get: () => top,
		set: (value: number) => {
			top = Math.max(0, Math.min(value, scrollHeight - 100));
		},
	});
}

/** The content resized: every live observer reports it. */
function resize() {
	flushSync(() => {
		for (const observer of observers) observer.fire();
	});
}

describe('MessageScroller', () => {
	it('follows the end while content grows', () => {
		render(Transcript);
		const viewport = screen.getByRole('region', { name: 'Conversation' });

		setMetrics(viewport, 300);
		resize();
		expect(viewport.scrollTop).toBe(200);

		setMetrics(viewport, 500);
		resize();
		expect(viewport.scrollTop).toBe(400);
	});

	it('lets go when the reader scrolls away, and shows the button', async () => {
		render(Transcript);
		const viewport = screen.getByRole('region', { name: 'Conversation' });
		setMetrics(viewport, 300);
		resize();
		expect(screen.queryByRole('button', { name: 'Scroll to latest' })).toBeNull();

		viewport.scrollTop = 50;
		await fireEvent.scroll(viewport);
		expect(screen.getByRole('button', { name: 'Scroll to latest' })).toBeTruthy();

		// More content arrives: the view stays where the reader put it.
		setMetrics(viewport, 500);
		resize();
		expect(viewport.scrollTop).toBe(50);
	});

	it('picks the follow back up when the reader returns to the end', async () => {
		render(Transcript);
		const viewport = screen.getByRole('region', { name: 'Conversation' });
		setMetrics(viewport, 300);
		resize();

		viewport.scrollTop = 50;
		await fireEvent.scroll(viewport);
		// Back within 24px of the end.
		viewport.scrollTop = 190;
		await fireEvent.scroll(viewport);

		setMetrics(viewport, 500);
		resize();
		expect(viewport.scrollTop).toBe(400);
	});

	it('does not follow with autoScroll off', () => {
		render(Transcript, { autoScroll: false, button: false });
		const viewport = screen.getByRole('region', { name: 'Conversation' });
		setMetrics(viewport, 300);
		resize();
		expect(viewport.scrollTop).toBe(0);
	});

	it('watches the content and the viewport with its one live observer', () => {
		render(Transcript);
		const viewport = screen.getByRole('region', { name: 'Conversation' });
		const content = screen.getByRole('log');

		const live = observers.filter((observer) => observer.watched.size > 0);
		expect(live).toHaveLength(1);
		expect(live[0].watched.has(content)).toBe(true);
		expect(live[0].watched.has(viewport)).toBe(true);

		setMetrics(viewport, 300);
		resize();
		expect(viewport.scrollTop).toBe(200);
	});

	// Ours: the anchor.
	it('leaves rows that mount with it as history, and sizes the spacer for a turn that arrives', async () => {
		const { rerender } = render(Transcript, { rows: [{ id: 'old', anchor: true }] });
		const viewport = screen.getByRole('region', { name: 'Conversation' });
		const spacer = viewport.lastElementChild as HTMLElement;
		await tick();
		await Promise.resolve();
		// History: no spacer.
		expect(spacer.style.height).toBe('');

		// A new turn far down a short reply: the spacer makes room to lift it to
		// the top. jsdom has no layout, so offsets are set by hand.
		setMetrics(viewport, 300);
		await rerender({
			rows: [
				{ id: 'old', anchor: true },
				{ id: 'new', anchor: true },
			],
		});
		flushSync();
		const row = viewport.querySelector<HTMLElement>('[data-row="new"]')!;
		expect(row).toBeTruthy();
		expect(spacer.style.height).not.toBe('');

		// The turn leaves: the spacer goes with it.
		await rerender({ rows: [{ id: 'old', anchor: true }] });
		flushSync();
		expect(spacer.style.height).toBe('0px');
	});

	// Ours: a real glide, in real layout.
	it.skipIf(isJSDOM)(
		'glides back to the end from the button, and lets the reader stop it',
		async () => {
			globalThis.ResizeObserver = original;
			const rows = Array.from({ length: 40 }, (_, i) => ({ id: `row-${i}` }));
			render(Transcript, { rows });
			const viewport = screen.getByRole('region', { name: 'Conversation' });
			// The test page loads no stylesheet: the viewport's own box, inline.
			viewport.style.cssText = 'height: 200px; overflow-y: auto; overflow-anchor: none';
			await wait(50);
			const end = viewport.scrollHeight - viewport.clientHeight;
			expect(end).toBeGreaterThan(200);
			expect(viewport.scrollTop).toBeGreaterThanOrEqual(end - 1);

			viewport.scrollTop = 0;
			await fireEvent.scroll(viewport);
			await wait(50);
			const button = screen.getByRole('button', { name: 'Scroll to latest' });
			await fireEvent.click(button);
			await wait(120);
			// Mid-glide: on its way, not there yet.
			expect(viewport.scrollTop).toBeGreaterThan(0);
			expect(viewport.scrollTop).toBeLessThan(end - 1);
			await wait(900);
			expect(viewport.scrollTop).toBeGreaterThanOrEqual(end - 1);

			// Away again, glide, and a wheel mid-flight stops it where it is.
			viewport.scrollTop = 0;
			await fireEvent.scroll(viewport);
			await wait(50);
			await fireEvent.click(screen.getByRole('button', { name: 'Scroll to latest' }));
			await wait(100);
			await fireEvent.wheel(viewport);
			const stopped = viewport.scrollTop;
			await wait(300);
			expect(viewport.scrollTop).toBe(stopped);
			expect(stopped).toBeLessThan(end - 1);
		},
	);
});
