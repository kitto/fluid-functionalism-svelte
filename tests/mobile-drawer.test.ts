// Ours: upstream has no MobileDrawer test. These pin Base UI's Dialog under the drawer's Motion
// slide: the panel opens named "Navigation", reports closes, holds its unmount for the exit,
// and hands focus back to the trigger.
import { render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import DrawerDemo from './fixtures/mobile-drawer/DrawerDemo.svelte';

const gone = () =>
	waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull(), {
		timeout: 2000,
	});

describe('MobileDrawer', () => {
	it('opens a navigation panel on the surface two levels up', async () => {
		render(DrawerDemo);
		await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
		const panel = await screen.findByRole('dialog');
		expect(panel).toHaveAccessibleName('Navigation');
		expect(panel.className).toContain('fixed top-0 left-0 bottom-0 w-64');
		expect(panel.className).toContain('overflow-y-auto p-4');
		expect(screen.getByRole('link', { name: 'Home' })).toBeTruthy();
	});

	it('reports an Escape close, plays the exit, then unmounts and refocuses the trigger', async () => {
		const onClose = vi.fn();
		render(DrawerDemo, { onClose });
		const trigger = screen.getByRole('button', { name: 'Menu' });
		await userEvent.click(trigger);
		await screen.findByRole('dialog');
		// Let the slide in land, as a reader's Escape would.
		await new Promise((resolve) => setTimeout(resolve, 400));
		await userEvent.keyboard('{Escape}');
		expect(onClose).toHaveBeenCalledTimes(1);
		// Held while the slide out runs.
		expect(screen.queryByRole('dialog', { hidden: true })).not.toBeNull();
		await gone();
		await waitFor(() => expect(document.activeElement).toBe(trigger));
	});

	it('closes when the parent sets `open` to false, without reporting it', async () => {
		const onClose = vi.fn();
		const view = render(DrawerDemo, { onClose });
		await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
		await screen.findByRole('dialog');
		flushSync(() => view.component.close());
		await gone();
		expect(onClose).not.toHaveBeenCalled();
	});

	it('hands focus to `triggerRef` on close, wherever it was before', async () => {
		const view = render(DrawerDemo);
		screen.getByRole('textbox', { name: 'Search' }).focus();
		flushSync(() => view.component.show());
		await screen.findByRole('dialog');
		await new Promise((resolve) => setTimeout(resolve, 400));
		await userEvent.keyboard('{Escape}');
		await gone();
		await waitFor(() =>
			expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Menu' })),
		);
	});
});
