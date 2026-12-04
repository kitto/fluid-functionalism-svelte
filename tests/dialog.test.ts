// Svelte-only, no upstream file. Upstream tests Dialog through CommandMenu (PENDING(command-menu));
// these pin what the probe has to prove: Base UI's Dialog under Motion's exit, through usePopupExit.
import { render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DialogDemo from './fixtures/dialog/DialogDemo.svelte';

describe('Dialog', () => {
	it('opens from the trigger with its title and description wired up', async () => {
		render(DialogDemo);
		await userEvent.click(screen.getByRole('button', { name: 'Open' }));
		const dialog = await screen.findByRole('dialog');
		expect(dialog).toHaveAccessibleName('Rename file');
		expect(dialog).toHaveAccessibleDescription('Pick a new name.');
		expect(dialog.getAttribute('data-testid')).toBe('panel');
		expect(dialog.className).toContain('max-w-[400px]');
	});

	it('runs the exit, then unmounts, on the ✕', async () => {
		const onOpenChange = vi.fn();
		render(DialogDemo, { open: undefined, onOpenChange });
		await userEvent.click(screen.getByRole('button', { name: 'Open' }));
		await screen.findByRole('dialog');
		await userEvent.click(screen.getByRole('button', { name: 'Close' }));
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
		// The popup is held while the exit spring runs, then released.
		expect(screen.queryByRole('dialog', { hidden: true })).not.toBeNull();
		await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull(), {
			timeout: 2000,
		});
	});

	it('closes on Escape and through a DialogClose', async () => {
		render(DialogDemo);
		await userEvent.click(screen.getByRole('button', { name: 'Open' }));
		await screen.findByRole('dialog');
		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull(), {
			timeout: 2000,
		});
		await userEvent.click(screen.getByRole('button', { name: 'Open' }));
		await screen.findByRole('dialog');
		await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull(), {
			timeout: 2000,
		});
	});

	it('a controlled close (open set to false) is replayed through Base UI and unmounts', async () => {
		const onOpenChange = vi.fn();
		const { rerender } = render(DialogDemo, { open: true, onOpenChange });
		await screen.findByRole('dialog');
		await rerender({ open: false, onOpenChange });
		await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull(), {
			timeout: 2000,
		});
		// The replayed close finds `open` already false: nothing to report.
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it('stays open on Escape while the app holds open at true', async () => {
		const onOpenChange = vi.fn();
		render(DialogDemo, { open: true, onOpenChange });
		await screen.findByRole('dialog');
		await userEvent.keyboard('{Escape}');
		expect(onOpenChange).toHaveBeenCalledWith(false);
		await new Promise((r) => setTimeout(r, 600));
		expect(screen.queryByRole('dialog')).not.toBeNull();
	});
});
