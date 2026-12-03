// Ours: keyed tabs that swap places keep their registrations. Svelte reruns each tab's
// registration effect with its new index, and one tab can take a slot before the other's
// cleanup releases it; that cleanup must not unregister the new holder. React runs every
// cleanup before any new effect, so upstream has no test for this.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { flushSync, tick } from 'svelte';
import ReorderTabs from './fixtures/tabs/ReorderTabs.svelte';

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

beforeEach(() => {
	// jsdom lays nothing out: every tab is 80px wide, placed by its index.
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

const settle = async () => {
	await new Promise((resolve) => setTimeout(resolve, 50));
	await tick();
};

it.each([0, 1])('hovers the tab at %i after two tabs swap places', async (index) => {
	const view = render(ReorderTabs, { labels: ['One', 'Two', 'Three', 'Four'] });
	await settle();
	await view.rerender({ labels: ['Two', 'One', 'Three', 'Four'] });
	await settle();
	const tabs = [...view.container.querySelectorAll<HTMLElement>('[role="tab"]')];
	tabs[index].focus();
	flushSync();
	const pills = [...view.container.querySelectorAll<HTMLElement>('[role="tablist"] > .bg-active')];
	// The selected pill first, then the hover pill.
	expect(pills.slice(1).at(-1)?.style.left).toBe(`${index * 80}px`);
});
