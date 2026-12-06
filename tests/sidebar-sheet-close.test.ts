// Ported from mickadesign/fluid-functionalism tests/sidebar-sheet-close.test.tsx @ 033f95e7
// Svelte: only the Base UI flavor is ported, so the Radix arm of describe.each is gone.
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SheetDemo from './fixtures/sidebar/SheetDemo.svelte';

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};

const sheet = () => document.querySelector('[data-mobile="true"]');
const dialogs = () => document.querySelectorAll('[role="dialog"]');

async function advance(ms: number) {
	await vi.advanceTimersByTimeAsync(ms);
	await tick();
}

function watchSheetAdds() {
	let added = 0;
	const hit = (n: Node) =>
		n instanceof Element &&
		(n.matches('[data-mobile="true"]') || !!n.querySelector('[data-mobile="true"]'));
	const mo = new MutationObserver((ms) => {
		for (const m of ms)
			m.addedNodes.forEach((n) => {
				if (hit(n)) added++;
			});
	});
	mo.observe(document.body, { childList: true, subtree: true });
	return {
		stop() {
			mo.takeRecords().forEach((m) =>
				m.addedNodes.forEach((n) => {
					if (hit(n)) added++;
				}),
			);
			mo.disconnect();
			return added;
		},
	};
}

async function settle() {
	for (let i = 0; i < 30; i++) await advance(100);
}

let matchMedia: typeof window.matchMedia;

beforeEach(() => {
	vi.useFakeTimers();
	matchMedia = window.matchMedia;
	window.matchMedia = ((query: string) =>
		({
			matches: true,
			media: query,
			onchange: null,
			addEventListener: () => {},
			removeEventListener: () => {},
			addListener: () => {},
			removeListener: () => {},
			dispatchEvent: () => false,
		}) as MediaQueryList) as typeof window.matchMedia;
});

afterEach(() => {
	cleanup();
	vi.useRealTimers();
	window.matchMedia = matchMedia;
});

describe('mobile sheet close (base)', () => {
	function setup() {
		render(SheetDemo);
	}

	async function openSheet() {
		await tick();
		const trigger = screen.getByLabelText('Toggle Sidebar');
		await fireEvent.click(trigger);
		await advance(100);
		expect(sheet()).not.toBeNull();
		return trigger;
	}

	it('a dismissed sheet stays closed', async () => {
		setup();
		await openSheet();

		const watch = watchSheetAdds();
		await fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
		await settle();
		// The sheet must never be mounted again after a dismiss.
		expect(watch.stop()).toBe(0);
		await advance(3000);
		expect(sheet()).toBeNull();
		expect(dialogs().length).toBe(0);

		await advance(3000);
		expect(sheet()).toBeNull();
		expect(dialogs().length).toBe(0);
	});

	it('a parent-driven close plays out and stays closed', async () => {
		setup();
		const trigger = await openSheet();

		const watch = watchSheetAdds();
		await fireEvent.click(trigger);
		await settle();
		expect(watch.stop()).toBe(0);
		await advance(3000);
		expect(sheet()).toBeNull();
		expect(dialogs().length).toBe(0);

		await advance(3000);
		expect(sheet()).toBeNull();
		expect(dialogs().length).toBe(0);
	});

	it('reopens after a close', async () => {
		setup();
		await openSheet();

		await fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
		await advance(3000);
		expect(sheet()).toBeNull();

		await fireEvent.click(screen.getByLabelText('Toggle Sidebar'));
		await advance(100);
		expect(sheet()).not.toBeNull();
	});
});
