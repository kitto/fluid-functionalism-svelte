// Ours: upstream has no ContextMenu test. These pin what registry/default/context-menu.tsx
// promises: a right-click opens the Dropdown at the pointer, text fields and filtered-out
// targets keep the browser's menu, Shift + F10 and the Menu key open it from the keyboard,
// the area carries data-open while its menu is open, and focus goes back on close.
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Area from './fixtures/context-menu/Area.svelte';

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};

afterEach(() => cleanup());

const anchor = () => document.querySelector<HTMLElement>('[data-context-menu-anchor]');
const menu = () => document.querySelector('[role="menu"]');

describe('ContextMenu', () => {
	it('opens at the pointer on a right-click, from an anchor in <body>', async () => {
		const onOpenChange = vi.fn();
		const view = render(Area, { onOpenChange });
		const row = view.getByText('Row');
		const fired = await fireEvent.contextMenu(row, { clientX: 120, clientY: 80 });
		expect(fired).toBe(false);
		await waitFor(() => expect(menu()).not.toBeNull());
		expect(onOpenChange).toHaveBeenCalledWith(true);
		const a = anchor()!;
		expect(a.parentElement).toBe(document.body);
		expect(a.style.left).toBe('120px');
		expect(a.style.top).toBe('80px');
		expect(view.getByTestId('area').hasAttribute('data-open')).toBe(true);
	});

	it('leaves text fields, filtered-out targets and a disabled menu to the browser', async () => {
		const plain = render(Area);
		expect(await fireEvent.contextMenu(plain.getByLabelText('Field'))).toBe(true);
		expect(anchor()).toBeNull();
		cleanup();
		const view = render(Area, { filter: (t: Element) => !!t.closest('[data-row]') });
		expect(await fireEvent.contextMenu(view.getByText('Gap'))).toBe(true);
		expect(anchor()).toBeNull();
		cleanup();
		const off = render(Area, { disabled: true });
		await fireEvent.contextMenu(off.getByText('Row'));
		expect(menu()).toBeNull();
	});

	it('opens under the focused element on Shift + F10 and on the Menu key', async () => {
		const view = render(Area);
		const row = view.getByText('Row');
		row.focus();
		await fireEvent.keyDown(row, { key: 'F10', shiftKey: true });
		await waitFor(() => expect(menu()).not.toBeNull());
		cleanup();
		const again = render(Area);
		const row2 = again.getByText('Row');
		row2.focus();
		await fireEvent.keyDown(row2, { key: 'ContextMenu' });
		await waitFor(() => expect(menu()).not.toBeNull());
	});

	it('runs an item', async () => {
		const onSelect = vi.fn();
		const view = render(Area, { onSelect });
		await fireEvent.contextMenu(view.getByText('Row'));
		await waitFor(() => expect(menu()).not.toBeNull());
		await fireEvent.click(view.getByRole('menuitem', { name: 'Reload' }));
		expect(onSelect).toHaveBeenCalledWith('Reload');
		await waitFor(() => expect(view.getByTestId('area').hasAttribute('data-open')).toBe(false));
	});

	it('returns focus to what had it, not to the hidden anchor, on Escape', async () => {
		const view = render(Area);
		const row = view.getByText('Row');
		row.focus();
		await fireEvent.keyDown(row, { key: 'ContextMenu' });
		await waitFor(() => expect(menu()?.contains(document.activeElement)).toBe(true));
		await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
		await waitFor(() => expect(menu()).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(row));
	});

	it('with nothing focused, returns focus to the area that was right-clicked', async () => {
		const view = render(Area);
		(document.activeElement as HTMLElement | null)?.blur();
		await fireEvent.contextMenu(view.getByText('Gap'), { clientX: 40, clientY: 40 });
		await waitFor(() => expect(menu()).not.toBeNull());
		const inMenu = menu()!.contains(document.activeElement) ? document.activeElement! : menu()!;
		await fireEvent.keyDown(inMenu, { key: 'Escape' });
		await waitFor(() => expect(menu()).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(view.getByTestId('area')));
	});

	it('takes a render snippet that spreads the handlers on its own element', async () => {
		const view = render(Area, { useRender: true });
		const area = view.getByTestId('area');
		expect(area.tagName).toBe('SECTION');
		await fireEvent.contextMenu(view.getByText('Row'), { clientX: 10, clientY: 10 });
		await waitFor(() => expect(menu()).not.toBeNull());
		expect(area.hasAttribute('data-open')).toBe(true);
	});
});
