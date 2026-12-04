// Svelte only: upstream has no component tests for the sidebar blocks. These check that the
// sidebar-app shell assembles from the workspace-header, search-field, user-footer and
// inset-topbar blocks.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';

import AppDemo from './fixtures/sidebar-blocks/AppDemo.svelte';

beforeEach(() => {
	// Desktop: the rail, not the drawer.
	vi.stubGlobal(
		'matchMedia',
		(query: string) =>
			({
				matches: false,
				media: query,
				addEventListener() {},
				removeEventListener() {},
			}) as unknown as MediaQueryList,
	);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

describe('sidebar-app', () => {
	it('assembles the header, search, sections and footer', async () => {
		render(AppDemo);
		await tick();
		expect(screen.getByRole('button', { name: 'Switch workspace' })).toBeTruthy();
		expect(screen.getByRole('textbox', { name: 'Search' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Platform' }).getAttribute('aria-expanded')).toBe(
			'true',
		);
		expect(screen.getByRole('button', { name: 'Home' }).getAttribute('aria-current')).toBe('page');
		expect(screen.getByRole('button', { name: 'Open user menu' })).toBeTruthy();
	});

	it('moves the active row on click and folds a section', async () => {
		render(AppDemo);
		await tick();
		await fireEvent.click(screen.getByRole('button', { name: 'Calendar' }));
		expect(screen.getByRole('button', { name: 'Calendar' }).getAttribute('aria-current')).toBe(
			'page',
		);
		expect(screen.getByRole('button', { name: 'Home' }).getAttribute('aria-current')).toBeNull();

		const platform = screen.getByRole('button', { name: 'Platform' });
		await fireEvent.click(platform);
		const folded = document.getElementById(platform.getAttribute('aria-controls')!)!;
		expect(folded.getAttribute('aria-hidden')).toBe('true');
	});

	it('keeps the header trigger out of reach until the sidebar peeks', async () => {
		render(AppDemo);
		await tick();
		const triggers = [...document.querySelectorAll<HTMLElement>('[data-sidebar="trigger"]')];
		const header = triggers.find((el) => el.closest('[data-sidebar="header"]'))!;
		expect(header.getAttribute('aria-hidden')).toBe('true');
		expect(header.getAttribute('tabindex')).toBe('-1');
	});
});

describe('sidebar-workspace-header', () => {
	it('renders a lockup outside the menu without a menu', async () => {
		render(AppDemo, { lockup: true });
		await tick();
		expect(screen.queryByRole('button', { name: 'Switch workspace' })).toBeNull();
		expect(screen.getByText('Lockup')).toBeTruthy();
	});
});
