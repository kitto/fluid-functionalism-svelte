// Ours: upstream's tooltip tests check its sources (tooltip-group-sides, tooltip-shortcut). These
// pin the behavior of registry/base/tooltip.tsx: the bubble's enter and held exit, the shortcut
// row, forceOpen, and a TooltipGroup handing one bubble from trigger to trigger.
import { render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import TooltipDemo from './fixtures/tooltip/TooltipDemo.svelte';
import TooltipInContainer from './fixtures/tooltip/TooltipInContainer.svelte';
import TooltipFollow from './fixtures/tooltip/TooltipFollow.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);

describe.skipIf(isJSDOM)('Tooltip', () => {
	it('opens on hover with its label in the bubble', async () => {
		render(TooltipDemo);
		await userEvent.hover(screen.getByRole('button', { name: 'S' }));
		const bubble = await screen.findByText('Save');
		expect(bubble.className).toContain('bg-foreground');
		expect(bubble.className).toContain('[text-box:trim-both_cap_alphabetic]');
	});

	it('keeps the popup through its exit, then unmounts it', async () => {
		render(TooltipDemo);
		const trigger = screen.getByRole('button', { name: 'S' });
		await userEvent.hover(trigger);
		const bubble = await screen.findByText('Save');
		await waitFor(() => expect(Number(getComputedStyle(bubble).opacity)).toBe(1));
		// Held while the exit spring runs: sampled every frame, it shows partway through its
		// fade before it leaves. A sample, not a check right after unhover, which a slow runner
		// can reach after the exit has already ended.
		const seen: number[] = [];
		let raf = 0;
		const sample = () => {
			if (bubble.isConnected) seen.push(Number(getComputedStyle(bubble).opacity));
			raf = requestAnimationFrame(sample);
		};
		sample();
		await userEvent.unhover(trigger);
		await waitFor(() => expect(screen.queryByText('Save')).toBeNull(), { timeout: 2000 });
		cancelAnimationFrame(raf);
		expect(seen.some((o) => o > 0 && o < 1)).toBe(true);
	});

	it('draws the shortcut as key caps after a trimmed label', async () => {
		render(TooltipDemo, { shortcut: '⌘S' });
		await userEvent.hover(screen.getByRole('button', { name: 'S' }));
		const label = await screen.findByText('Save');
		expect(label.className).toBe('[text-box:trim-both_cap_alphabetic]');
		const row = label.parentElement!;
		expect(row.className).toBe('flex items-center gap-2');
		expect(row.querySelectorAll('kbd')).toHaveLength(2);
	});

	it('shows while forceOpen is true and hides when it turns false', async () => {
		const view = render(TooltipDemo, { forceOpen: true });
		expect(await screen.findByText('Save')).toBeTruthy();
		await view.rerender({ forceOpen: false });
		await waitFor(() => expect(screen.queryByText('Save')).toBeNull(), { timeout: 2000 });
	});

	it('stays closed on hover while forceOpen is false', async () => {
		render(TooltipDemo, { forceOpen: false });
		await userEvent.hover(screen.getByRole('button', { name: 'S' }));
		await new Promise((r) => setTimeout(r, 300));
		expect(screen.queryByText('Save')).toBeNull();
	});

	it('stays open on Escape while forceOpen is true', async () => {
		render(TooltipDemo, { forceOpen: true });
		expect(await screen.findByText('Save')).toBeTruthy();
		screen.getByRole('button', { name: 'S' }).focus();
		await userEvent.keyboard('{Escape}');
		await new Promise((r) => setTimeout(r, 300));
		expect(screen.queryByText('Save')).not.toBeNull();
	});

	it('hands one bubble from trigger to trigger in a group', async () => {
		render(TooltipDemo, { group: true });
		await userEvent.hover(screen.getByRole('button', { name: 'B' }));
		await screen.findByText('Bold');
		await userEvent.hover(screen.getByRole('button', { name: 'I' }));
		await screen.findByText('Italic');
		// The first bubble is released at once, not faded.
		await waitFor(() => expect(screen.queryByText('Bold')).toBeNull(), { timeout: 1000 });
		// Grouped bubbles let the pointer through to the next trigger.
		const positioner = screen.getByText('Italic').closest('[data-side]')!.parentElement!;
		expect(
			positioner.className.includes('pointer-events-none') ||
				screen.getByText('Italic').closest('.pointer-events-none') !== null,
		).toBe(true);
	});

	it('portals into a container bound after it mounts', async () => {
		render(TooltipInContainer);
		const bubble = await screen.findByText('Inside');
		await waitFor(() => expect(screen.getByTestId('container').contains(bubble)).toBe(true));
	});

	it('drops the cursor offset when follow mode is turned off', async () => {
		const { rerender } = render(TooltipFollow, { followCursor: 'y' });
		const bubble = await screen.findByText('Follow');
		const trigger = screen.getByRole('button', { name: 'F' });
		const rect = trigger.getBoundingClientRect();
		trigger.dispatchEvent(
			new PointerEvent('pointermove', {
				bubbles: true,
				clientX: rect.left + rect.width / 2,
				clientY: rect.top + rect.height / 2 + 60,
			}),
		);
		// The popup's own element, around the bubble, carries the offset.
		const follower = () => bubble.parentElement!;
		await waitFor(() => expect(follower().style.transform).toContain('60px'));
		await rerender({ followCursor: undefined });
		await waitFor(() => expect(follower().style.transform).toBe(''));
	});
});
