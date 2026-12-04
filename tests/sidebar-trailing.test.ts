// Svelte only: the badge and actions register with their row through context (upstream counts the
// row's children), so these pin the gutter each row's button reserves.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';

import { rowGutter } from '../registry/default/sidebar-menu/sidebar-menu.svelte.js';
import TrailingDemo from './fixtures/sidebar/TrailingDemo.svelte';

afterEach(cleanup);

const gutters = (name: string) => {
	const button = screen.getByRole('button', { name });
	return [
		button.style.getPropertyValue('--row-gutter'),
		button.style.getPropertyValue('--row-gutter-hover'),
	];
};

describe('SidebarMenu trailing gutter', () => {
	it('reserves the run each row carries', async () => {
		render(TrailingDemo);
		await tick();
		expect(gutters('Plain')).toEqual([`${rowGutter(0, false)}px`, `${rowGutter(0, false)}px`]);
		expect(gutters('Badged')).toEqual([`${rowGutter(0, true)}px`, `${rowGutter(0, true)}px`]);
		expect(gutters('One action')).toEqual([`${rowGutter(1, false)}px`, `${rowGutter(1, false)}px`]);
		// Hover-revealed actions: the badge alone at rest, the whole run on hover.
		expect(gutters('Cluster')).toEqual([`${rowGutter(0, true)}px`, `${rowGutter(2, true)}px`]);
	});

	it('gives the gutter back when the parts unmount', async () => {
		const { rerender } = render(TrailingDemo);
		await tick();
		await rerender({ cluster: false });
		expect(screen.queryByRole('button', { name: 'Cluster' })).toBeNull();
		expect(gutters('One action')).toEqual([`${rowGutter(1, false)}px`, `${rowGutter(1, false)}px`]);
	});
});
