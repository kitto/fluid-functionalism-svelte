// Svelte only: upstream has no component test for the dialog-sidebar block. These check that the
// settings dialog opens on its first section and the sidebar moves between sections.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';

import { SettingsDialog } from '#lib/components/dialog-sidebar/index.js';

afterEach(cleanup);

describe('SettingsDialog', () => {
	it('opens on the default section, named by its sidebar title', async () => {
		render(SettingsDialog, { defaultOpen: true });
		await tick();
		const dialog = await screen.findByRole('dialog', { name: 'Settings' });
		expect(dialog).toBeTruthy();
		expect(screen.getByRole('button', { name: 'General' }).getAttribute('aria-current')).toBe(
			'page',
		);
		expect(screen.getByRole('textbox', { name: 'Workspace name' })).toBeTruthy();
	});

	it('switches the panel from the sidebar', async () => {
		render(SettingsDialog, { defaultOpen: true, defaultSection: 'security' });
		await tick();
		await screen.findByRole('dialog', { name: 'Settings' });
		expect(screen.getByRole('switch', { name: 'Two-factor authentication' })).toBeTruthy();

		await fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
		const digest = screen.getByRole('switch', { name: 'Daily digest' });
		expect(digest.getAttribute('aria-checked')).toBe('true');
		await fireEvent.click(digest);
		expect(screen.getByRole('switch', { name: 'Daily digest' }).getAttribute('aria-checked')).toBe(
			'false',
		);
		expect(screen.queryByRole('switch', { name: 'Two-factor authentication' })).toBeNull();
	});
});
