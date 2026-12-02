// Ported from mickadesign/fluid-functionalism tests/dropdown-submenu.test.tsx @ 6c7bfa59
/**
 * Dropdown submenus, both flavors. While a submenu is open its trigger row
 * stays lit in the parent menu: pointer moves over the parent (the pointer
 * crossing other rows inside the primitive's safe area) don't move the
 * highlight. The submenu renders through a portal but is a React child of
 * the parent popup, so its events bubble into the parent's handlers: focus
 * on a submenu row must not light the parent row with the same index, and a
 * click on one must not reach the parent's gap-click routing (which would
 * click the parent's highlighted row too).
 *
 * Svelte: `act(() => el.focus())` is `el.focus()` then `await tick()`, and `rerender` takes the
 * fixture's new props.
 */
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import Submenu from './fixtures/dropdown/Submenu.svelte';
import NestedSubmenus from './fixtures/dropdown/NestedSubmenus.svelte';
import SubmenuSide from './fixtures/dropdown/SubmenuSide.svelte';

// jsdom has neither ResizeObserver nor matchMedia; the hover hook observes
// the rows with one, the popup's ScrollArea touch check reads the other.
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};

const frame = () => new Promise((r) => setTimeout(r, 32)).then(() => tick());

/** The highlighted row index the menu's fluid hover reports, or null. */
function activeIn(menu: HTMLElement) {
	return (
		menu
			.querySelector('[data-fluid-hover-active-index]')
			?.getAttribute('data-fluid-hover-active-index') ?? null
	);
}

// DIVERGENCE: only the Base UI flavor is ported; upstream also runs these against Radix.
describe.each([['base']] as const)('%s dropdown submenu', () => {
	async function setup() {
		const onTriggerClick = vi.fn();
		const onPick = vi.fn();
		const props = { onTriggerClick, onPick };
		const view = render(Submenu, { subOpen: false, ...props });
		// Let the menu's open autofocus land on its first row, then open the
		// submenu, as a user would. Waited on, not timed: under a loaded run
		// the autofocus's frames can land late.
		await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('Rename'));
		await view.rerender({ subOpen: true });
		await waitFor(() => expect(view.getAllByRole('menu')).toHaveLength(2));
		const [parent, sub] = view.getAllByRole('menu');
		await waitFor(() => expect(activeIn(parent)).toBe('1'));
		return { view, parent, sub, onTriggerClick, onPick };
	}

	it('renders the submenu beside a trigger row with a chevron', async () => {
		const { view, parent, sub } = await setup();
		const trigger = view.getByRole('menuitem', { name: 'Move to' });
		expect(parent.contains(trigger)).toBe(true);
		expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
		expect(trigger.querySelector('svg')).not.toBeNull();
		expect(sub.contains(view.getByRole('menuitem', { name: 'Inbox' }))).toBe(true);
	});

	it('keeps the trigger lit while the pointer crosses the parent', async () => {
		const { view, parent } = await setup();
		expect(activeIn(parent)).toBe('1');
		// A pointer move over the parent, away from the trigger. It moves over
		// the list rather than onto a row: in a browser the primitive keeps a
		// row from reacting while the pointer is in the safe area (Base UI
		// switches its pointer events off), which jsdom can't reproduce.
		const list = parent.querySelector<HTMLElement>('[data-fluid-hover-active-index]')!;
		await fireEvent.mouseMove(list, { clientX: 5, clientY: 500 });
		await frame();
		expect(activeIn(parent)).toBe('1');
		// The pointer leaving the parent for the submenu.
		await fireEvent.mouseOut(view.getByRole('menuitem', { name: 'Delete' }), {
			relatedTarget: document.body,
		});
		await frame();
		expect(activeIn(parent)).toBe('1');
	});

	it('re-entering the parent keeps the held highlight instead of re-keying it', async () => {
		// jsdom lays nothing out; give rows a size so the highlight measures and
		// renders.
		const size = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
		Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
			configurable: true,
			get: () => 36,
		});
		try {
			const { view, parent } = await setup();
			await frame();
			const before = parent.querySelector('[data-slot="fluid-hover-highlight"]');
			expect(before).not.toBeNull();
			// The pointer comes back into the parent from outside the menu, then
			// focus moves to the row it rests on. A new hover session would re-key
			// the highlight: a new element fading in instead of the held one
			// gliding over.
			const del = view.getByRole('menuitem', { name: 'Delete' });
			await fireEvent.mouseOver(del, { relatedTarget: document.body });
			del.focus();
			await frame();
			expect(activeIn(parent)).toBe('2');
			const after = parent.querySelectorAll('[data-slot="fluid-hover-highlight"]');
			expect(after).toHaveLength(1);
			expect(after[0]).toBe(before);
		} finally {
			if (size) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', size);
		}
	});

	it('does not light the parent row a submenu row shares an index with', async () => {
		const { view, parent, sub } = await setup();
		view.getByRole('menuitem', { name: 'Inbox' }).focus();
		await frame();
		expect(activeIn(sub)).toBe('0');
		expect(activeIn(parent)).toBe('1');
	});

	it("a click on a submenu row picks it and never reaches the parent's rows", async () => {
		const { view, onTriggerClick, onPick } = await setup();
		await fireEvent.click(view.getByRole('menuitem', { name: 'Archive' }));
		expect(onPick).toHaveBeenCalledTimes(1);
		expect(onPick).toHaveBeenCalledWith('Archive');
		expect(onTriggerClick).not.toHaveBeenCalled();
	});

	// Closing hands the highlight back: to the row focus is on (the open
	// autofocus left it on "Rename"), else to the row under the pointer, else
	// to nothing.
	it('on close, the highlight goes to the focused parent row', async () => {
		const { view, parent } = await setup();
		expect(activeIn(parent)).toBe('1');
		await view.rerender({ subOpen: false });
		await frame();
		expect(activeIn(parent)).toBe('0');
	});

	it('on close with the pointer elsewhere, the highlight follows focus or clears', async () => {
		const { view, parent } = await setup();
		(document.activeElement as HTMLElement | null)?.blur();
		await tick();
		await view.rerender({ subOpen: false });
		await frame();
		// Base UI hands focus back to the trigger as its submenu closes; Radix
		// leaves it where it was (nowhere, here).
		const focused = document.activeElement?.closest('[data-fluid-hover-index]');
		expect(activeIn(parent)).toBe(
			focused && parent.contains(focused) ? focused.getAttribute('data-fluid-hover-index') : null,
		);
	});

	it('when the whole menu closes, its last highlight fades out with it', async () => {
		const { view, parent } = await setup();
		await view.rerender({ subOpen: false, rootOpen: false });
		expect(activeIn(parent)).toBe('1');
	});
});

// A submenu inside a submenu: the middle menu is both a held child of the
// root and the host of the innermost one.
describe.each([['base']] as const)('%s nested submenus', () => {
	async function setup() {
		const onMoveTo = vi.fn();
		const onArchive = vi.fn();
		const onPick = vi.fn();
		const view = render(NestedSubmenus, { depth: 0, onMoveTo, onArchive, onPick });
		await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('Rename'));
		await view.rerender({ depth: 1 });
		await waitFor(() => expect(view.getAllByRole('menu')).toHaveLength(2));
		await view.rerender({ depth: 2 });
		await waitFor(() => expect(view.getAllByRole('menu')).toHaveLength(3));
		const [root, middle, inner] = view.getAllByRole('menu');
		return { view, root, middle, inner, onMoveTo, onArchive, onPick };
	}

	it('renders all 3 menus, each submenu in its own popup', async () => {
		const { view, root, middle, inner } = await setup();
		expect(root.contains(view.getByRole('menuitem', { name: 'Move to' }))).toBe(true);
		expect(middle.contains(view.getByRole('menuitem', { name: 'Archive' }))).toBe(true);
		expect(inner.contains(view.getByRole('menuitem', { name: '2026' }))).toBe(true);
	});

	it('keeps both triggers lit, each in its own menu', async () => {
		const { root, middle } = await setup();
		await waitFor(() => {
			expect(activeIn(root)).toBe('1');
			expect(activeIn(middle)).toBe('1');
		});
	});

	it('focus in the innermost menu lights a row there only', async () => {
		const { view, root, middle, inner } = await setup();
		view.getByRole('menuitem', { name: '2025' }).focus();
		await frame();
		expect(activeIn(inner)).toBe('0');
		expect(activeIn(middle)).toBe('1');
		expect(activeIn(root)).toBe('1');
	});

	it('a click in the innermost menu picks once and reaches no trigger', async () => {
		const { view, onMoveTo, onArchive, onPick } = await setup();
		await fireEvent.click(view.getByRole('menuitem', { name: '2026' }));
		expect(onPick).toHaveBeenCalledTimes(1);
		expect(onPick).toHaveBeenCalledWith('2026');
		expect(onMoveTo).not.toHaveBeenCalled();
		expect(onArchive).not.toHaveBeenCalled();
	});
});

// Both flavors open a submenu toward the reading direction's end, read from
// each primitive's own DirectionProvider.
describe.each([['base']] as const)('%s submenu side', () => {
	it.each([
		['ltr', 'right'],
		['rtl', 'left'],
	] as const)('in %s it opens on the %s', async (dir, side) => {
		const view = render(SubmenuSide, { dir });
		// One read: with both menus open from mount, Radix's focus handling can
		// close and reopen the sub between two separate reads, which left the
		// second one holding a menu that no longer exists.
		await waitFor(() => {
			const menus = view.getAllByRole('menu');
			expect(menus).toHaveLength(2);
			expect(menus[1].closest('[data-side]')?.getAttribute('data-side')).toBe(side);
		});
	});
});
