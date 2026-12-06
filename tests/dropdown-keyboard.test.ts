// Ported from mickadesign/fluid-functionalism tests/dropdown-keyboard.test.tsx @ 033f95e7
/**
 * Dropdown popup rows: Enter and Space on a focused row select it, and a
 * click selects it exactly once, in both flavors. Base UI's Enter/Space call
 * the item primitive's own onClick prop and dispatch no DOM click, so a
 * handler living on the row div only heard the mouse (issue #33). Radix
 * clicks the row on Enter/Space, so its keyboard path already worked.
 *
 * With a DropdownSearch, the field is one stop in the ring of rows: arrowing
 * off the first or last row returns to it, as its own ↓ / ↑ leave it.
 * While it has focus no row is highlighted, and Enter there picks nothing.
 *
 * Svelte: `act(() => el.focus())` is `el.focus()` then `await tick()`; fireEvent awaits the
 * update itself. The field listens for `input` (React's onChange), so `fireEvent.change` is
 * `fireEvent.input`.
 */
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import PopupRows from './fixtures/dropdown/PopupRows.svelte';
import Searchable from './fixtures/dropdown/Searchable.svelte';

// jsdom has neither ResizeObserver nor matchMedia; the hover hook observes
// the rows with one, the popup's ScrollArea touch check reads the other.
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};

const kinds = ['action', 'radio', 'checkbox'] as const;
const roles = {
	action: 'menuitem',
	radio: 'menuitemradio',
	checkbox: 'menuitemcheckbox',
} as const;

async function focus(el: HTMLElement) {
	el.focus();
	await tick();
}

// DIVERGENCE: only the Base UI flavor is ported; upstream also runs these against Radix.
describe.each([['base']] as const)('%s dropdown popup', () => {
	function setup(kind: (typeof kinds)[number]) {
		const onSelect = vi.fn();
		const view = render(PopupRows, { kind, onSelect });
		const row = view.getByRole(roles[kind], { name: 'Recents' });
		return { row, onSelect };
	}

	for (const kind of kinds) {
		it(`selects a focused ${kind} row with Enter`, async () => {
			const { row, onSelect } = setup(kind);
			await focus(row);
			await fireEvent.keyDown(row, { key: 'Enter' });
			expect(onSelect).toHaveBeenCalledTimes(1);
			expect(onSelect).toHaveBeenCalledWith(1);
		});

		it(`selects a focused ${kind} row with Space`, async () => {
			const { row, onSelect } = setup(kind);
			await focus(row);
			await fireEvent.keyDown(row, { key: ' ' });
			await fireEvent.keyUp(row, { key: ' ' });
			expect(onSelect).toHaveBeenCalledTimes(1);
			expect(onSelect).toHaveBeenCalledWith(1);
		});

		it(`selects a clicked ${kind} row once`, async () => {
			const { row, onSelect } = setup(kind);
			await fireEvent.click(row);
			expect(onSelect).toHaveBeenCalledTimes(1);
			expect(onSelect).toHaveBeenCalledWith(1);
		});
	}
});

describe.each([['base']] as const)('%s dropdown search', () => {
	function setup(props: { autoFocus?: boolean; disabled?: string } = {}) {
		const onSelect = vi.fn();
		const view = render(Searchable, { onSelect, ...props });
		const field = view.getByRole('searchbox');
		const row = (name: string) => view.getByRole('menuitem', { name });
		const lit = () =>
			view.baseElement
				.querySelector<HTMLElement>('[data-fluid-hover-active]')
				?.getAttribute('aria-label') ?? null;
		return { view, field, row, lit, onSelect };
	}

	it('picks nothing with Enter in the field', async () => {
		const { view, field, onSelect } = setup();
		await focus(field);
		await fireEvent.input(field, { target: { value: 're' } });
		await fireEvent.keyDown(field, { key: 'Enter' });
		expect(onSelect).not.toHaveBeenCalled();
		expect(view.queryByRole('searchbox')).not.toBeNull();
	});

	it('picks the row arrowed onto from the field', async () => {
		const { field, onSelect } = setup();
		await focus(field);
		await fireEvent.keyDown(field, { key: 'ArrowDown' });
		await fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
		expect(onSelect).toHaveBeenCalledTimes(1);
		expect(onSelect).toHaveBeenCalledWith('Teamspaces');
	});

	it('leaves the row the open focuses unlit', async () => {
		// The primitive's open autofocus lands on the first row a frame before
		// the field takes over; no key or pointer has acted yet.
		const { row, lit } = setup();
		await focus(row('Teamspaces'));
		expect(lit()).toBeNull();
	});

	it("lights the row the open focuses when the field doesn't autofocus", async () => {
		const { row, lit } = setup({ autoFocus: false });
		await focus(row('Teamspaces'));
		expect(lit()).toBe('Teamspaces');
	});

	it('keeps focus on a row when autoFocus turns on while open', async () => {
		// Upstream reads `autoFocus` through a ref when the menu opens, so a later change
		// doesn't move focus.
		const { view, row } = setup({ autoFocus: false });
		await focus(row('Teamspaces'));
		await view.rerender({ autoFocus: true });
		for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
		expect(document.activeElement).toBe(row('Teamspaces'));
	});

	it('returns to the field from a disabled row past either end', async () => {
		// Base UI lets arrows land on disabled rows; Radix skips them.
		const first = setup({ disabled: 'Teamspaces' });
		await focus(first.row('Teamspaces'));
		await fireEvent.keyDown(first.row('Teamspaces'), { key: 'ArrowUp' });
		expect(document.activeElement).toBe(first.field);
		cleanup();
		const last = setup({ disabled: 'Favorites' });
		await focus(last.row('Favorites'));
		await fireEvent.keyDown(last.row('Favorites'), { key: 'ArrowDown' });
		expect(document.activeElement).toBe(last.field);
	});

	it('highlights a row arrowed onto, and no row while the field has focus', async () => {
		const { field, row, lit } = setup();
		await focus(field);
		await fireEvent.keyDown(field, { key: 'ArrowDown' });
		expect(document.activeElement).toBe(row('Teamspaces'));
		expect(lit()).toBe('Teamspaces');
		await focus(field);
		expect(lit()).toBeNull();
		await fireEvent.input(field, { target: { value: 'e' } });
		expect(lit()).toBeNull();
	});

	it('clears the highlight when ArrowUp returns to the field', async () => {
		const { field, row, lit } = setup();
		await focus(field);
		await fireEvent.keyDown(field, { key: 'ArrowDown' });
		expect(lit()).toBe('Teamspaces');
		await fireEvent.keyDown(row('Teamspaces'), { key: 'ArrowUp' });
		expect(document.activeElement).toBe(field);
		expect(lit()).toBeNull();
	});

	it('returns to the field with ArrowUp on the first row', async () => {
		const { field, row } = setup();
		await focus(row('Teamspaces'));
		await fireEvent.keyDown(row('Teamspaces'), { key: 'ArrowUp' });
		expect(document.activeElement).toBe(field);
	});

	it('returns to the field with ArrowDown on the last row', async () => {
		const { field, row } = setup();
		await focus(row('Favorites'));
		await fireEvent.keyDown(row('Favorites'), { key: 'ArrowDown' });
		expect(document.activeElement).toBe(field);
	});

	it('leaves arrows between rows to the menu', async () => {
		const { field, row } = setup();
		await focus(row('Recents'));
		await fireEvent.keyDown(row('Recents'), { key: 'ArrowUp' });
		expect(document.activeElement).not.toBe(field);
	});

	it('leaves the field for the first and last row', async () => {
		const { field, row } = setup();
		await focus(field);
		await fireEvent.keyDown(field, { key: 'ArrowDown' });
		expect(document.activeElement).toBe(row('Teamspaces'));
		await focus(field);
		await fireEvent.keyDown(field, { key: 'ArrowUp' });
		expect(document.activeElement).toBe(row('Favorites'));
	});
});
