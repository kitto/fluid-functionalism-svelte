// Svelte-only: motion/react brings back a value that only an interrupted exit set. When focus
// leaves a tab and returns before the ring's fade-out ends, the ring must end at full opacity.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { flushSync, tick } from 'svelte';
import FourTabs from './fixtures/tabs/FourTabs.svelte';

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

beforeEach(() => {
	vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80);
	vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(32);
	vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(
		function (this: HTMLElement) {
			const index = this.getAttribute('data-fluid-hover-index');
			return index === null ? 0 : Number(index) * 80;
		},
	);
});
afterEach(() => {
	vi.restoreAllMocks();
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

it('brings the focus ring back to full opacity when focus returns mid-fade', async () => {
	const view = render(FourTabs);
	await wait(50);
	await tick();
	const tabs = [...view.container.querySelectorAll<HTMLElement>('[role="tab"]')];
	const ring = () => view.container.querySelector<HTMLElement>('[class*="--focus-ring"]');

	tabs[1].focus();
	flushSync();
	await wait(200);
	expect(ring()).not.toBeNull();

	tabs[1].blur();
	flushSync();
	await wait(40);
	const fading = Number(getComputedStyle(ring()!).opacity || 1);
	expect(fading).toBeLessThan(1);

	tabs[1].focus();
	flushSync();
	await wait(400);
	expect(Number(getComputedStyle(ring()!).opacity || 1)).toBe(1);
});
