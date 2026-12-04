// Ours: the site's Hover setting (src/lib/docs/hover-mode*, src/lib/site/hover). Upstream's site
// shims have no test of their own; these cover what the right panel's Hover row and H rely on.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, within } from '@testing-library/svelte';
import Host from './fixtures/hover-mode/Host.svelte';
import List from './fixtures/hover-mode/List.svelte';

// Fluid hover reads the pointer on the next frame.
const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

afterEach(() => {
	cleanup();
	document.cookie = 'ff_hover=; path=/; max-age=0';
});

describe('hover mode', () => {
	it('is fluid outside the provider', () => {
		const { getByTestId } = render(List);
		expect(getByTestId('list').dataset.mode).toBe('fluid');
	});

	it('H flips the setting, saves it, and the site hook follows', async () => {
		const { getByTestId } = render(Host);
		const list = getByTestId('list');
		const row = (i: number) => within(list).getByTestId(`row-${i}`);
		expect(list.dataset.mode).toBe('fluid');
		await fireEvent.mouseEnter(list);
		await fireEvent.mouseMove(row(1));
		await frame();
		expect(list.dataset.active).toBe('1');

		await fireEvent.keyDown(document.body, { key: 'h' });
		expect(list.dataset.mode).toBe('standard');
		expect(document.cookie).toContain('ff_hover=standard');
		// The idle implementation let go of its row; the pointer drives the active one.
		expect(list.dataset.active).toBe('');
		await fireEvent.mouseMove(row(2));
		await frame();
		expect(list.dataset.active).toBe('2');

		await fireEvent.keyDown(document.body, { key: 'H' });
		expect(list.dataset.mode).toBe('fluid');
		expect(document.cookie).toContain('ff_hover=fluid');
	});

	it('leaves H alone with a modifier or in a field', async () => {
		const { getByTestId } = render(Host);
		await fireEvent.keyDown(document.body, { key: 'h', metaKey: true });
		const input = document.body.appendChild(document.createElement('input'));
		await fireEvent.keyDown(input, { key: 'h' });
		input.remove();
		expect(getByTestId('list').dataset.mode).toBe('fluid');
	});

	it('an override pins its subtree whatever the setting says', async () => {
		const { getByTestId } = render(Host, { defaultMode: 'standard' });
		expect(getByTestId('list').dataset.mode).toBe('standard');
		expect(getByTestId('pinned').dataset.mode).toBe('fluid');
		await fireEvent.keyDown(document.body, { key: 'h' });
		expect(getByTestId('list').dataset.mode).toBe('fluid');
		expect(getByTestId('pinned').dataset.mode).toBe('fluid');
	});
});
