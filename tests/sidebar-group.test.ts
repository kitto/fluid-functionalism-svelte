// Svelte only: no upstream test covers the collapsible group. Matt chose (2026-12-04) that a
// collapsible SidebarGroup folds what its SidebarGroupContent wraps; these pin that.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';

import GroupDemo from './fixtures/sidebar/GroupDemo.svelte';

afterEach(cleanup);

const label = () => screen.getByRole('button', { name: 'Components' });
const folded = () => document.getElementById(label().getAttribute('aria-controls')!)!;

describe('collapsible SidebarGroup', () => {
	it('makes the label a toggle that controls the content wrapper', async () => {
		render(GroupDemo);
		expect(label().getAttribute('aria-expanded')).toBe('true');
		expect(folded().contains(screen.getByRole('list', { name: 'Components' }))).toBe(true);
		expect(folded().getAttribute('aria-hidden')).toBeNull();

		await fireEvent.click(label());
		expect(label().getAttribute('aria-expanded')).toBe('false');
		expect(folded().getAttribute('aria-hidden')).toBe('true');
		expect(label().closest('[data-sidebar="group"]')!.getAttribute('data-state')).toBe('closed');

		await fireEvent.click(label());
		expect(label().getAttribute('aria-expanded')).toBe('true');
		expect(folded().getAttribute('aria-hidden')).toBeNull();
	});

	it('starts closed with defaultOpen false', () => {
		render(GroupDemo, { defaultOpen: false });
		expect(label().getAttribute('aria-expanded')).toBe('false');
		expect(folded().getAttribute('aria-hidden')).toBe('true');
	});

	it('follows a controlled open and reports toggles', async () => {
		const onOpenChange = vi.fn();
		const { rerender } = render(GroupDemo, { open: false, onOpenChange });
		expect(label().getAttribute('aria-expanded')).toBe('false');
		await fireEvent.click(label());
		expect(onOpenChange).toHaveBeenCalledWith(true);
		expect(label().getAttribute('aria-expanded')).toBe('true');
		await rerender({ open: false });
		expect(label().getAttribute('aria-expanded')).toBe('false');
	});

	it('pads the label past the header actions', async () => {
		render(GroupDemo, { action: true });
		await tick();
		expect(label().style.getPropertyValue('--group-actions-pad')).toBe('34px');
		expect(label().className).toContain('pr-[var(--group-actions-pad)]');
	});

	it('renders a plain label and content when not collapsible', () => {
		const { container } = render(GroupDemo, { collapsible: false });
		expect(screen.queryByRole('button', { name: 'Components' })).toBeNull();
		const group = container.querySelector('[data-sidebar="group"]')!;
		expect(group.getAttribute('data-state')).toBeNull();
		expect(group.querySelector('[data-sidebar="group-label"]')!.tagName).toBe('DIV');
		expect(group.querySelector('[data-sidebar="group-content"]')!.parentElement).toBe(group);
	});
});
