// Ported from mickadesign/fluid-functionalism tests/ui-polish.test.tsx @ 033f95e7
/**
 * UI polish guards (the emil-ui-polish audit, 2026-11-02):
 * - a loading Button is busy, not dimmed like a disabled one;
 * - the Slider reserves the wider end of its scale (a negative min);
 * - TableEmpty spans the table and holds the height of its rows;
 * - shortcut caps paint for the visitor's platform on the server, and
 *   hydrate without swapping;
 * - no results keeps the last results' height in CommandMenu, Combobox and
 *   a searchable Dropdown;
 * - the file-remove badge never takes taps while hidden, and shows on touch.
 *
 * Svelte: the "registry source" guards read files and are in ui-polish.node.test.ts. Only the
 * Base UI flavor is ported.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Button } from '#lib/components/ui/button/index.js';
import { Slider } from '#lib/components/ui/slider/index.js';
import { createRawSnippet } from 'svelte';
import Empty from './fixtures/table/Empty.svelte';
import FileRemove from './fixtures/input-message/FileRemove.svelte';
import Frameworks from './fixtures/combobox/Frameworks.svelte';

// jsdom does no layout: every box reports this height, so "the height the
// last results showed" is a known number.
const BOX_HEIGHT = 168;

// jsdom has no ResizeObserver; the slider observes its track with one.
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
// `hoverNone` flips the (hover: none) query for touch cases.
let hoverNone = false;
window.matchMedia = ((query: string) =>
	({
		matches: query.includes('hover: none') ? hoverNone : false,
		media: query,
		onchange: null,
		addEventListener: () => {},
		removeEventListener: () => {},
		addListener: () => {},
		removeListener: () => {},
		dispatchEvent: () => false,
	}) as MediaQueryList) as typeof window.matchMedia;
afterEach(() => {
	hoverNone = false;
});

const label = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe.each([['base', Button]] as const)('%s Button loading', (_name, Button) => {
	it('is busy and disabled, and only real disabled dims', async () => {
		const { getByRole, rerender } = render(Button, {
			loading: true,
			disabled: undefined,
			children: label('Save'),
		});
		const button = getByRole('button');
		expect(button.getAttribute('aria-busy')).toBe('true');
		expect(button.hasAttribute('disabled')).toBe(true);
		expect(button.className).toContain('disabled:not-aria-busy:opacity-50');
		expect(button.className).not.toMatch(/(^|\s)disabled:opacity-50/);
		await rerender({ loading: undefined, disabled: true, children: label('Save') });
		expect(getByRole('button').hasAttribute('aria-busy')).toBe(false);
	});
});

describe.each([['base', Slider]] as const)('%s Slider value width', (_name, Slider) => {
	it('reserves the negative min when it prints wider than max (compact engine)', () => {
		const { container } = render(Slider, {
			size: 'compact',
			value: 0,
			onChange: () => {},
			min: -100,
			max: 50,
		});
		const ghosts = [...container.querySelectorAll('[aria-hidden="true"].invisible')].map(
			(el) => el.textContent,
		);
		expect(ghosts).toContain('-100');
		expect(ghosts).toContain('50');
	});

	it('joins a range with an en dash, in the ghost and on screen', () => {
		const { container } = render(Slider, {
			size: 'compact',
			value: [10, 40],
			onChange: () => {},
			min: 0,
			max: 100,
		});
		expect(container.textContent).toContain('10–40');
		expect(container.textContent).not.toContain('—');
	});

	it('sizes the comfortable value slot for the longer end', () => {
		const { container } = render(Slider, { value: 0, onChange: () => {}, min: -1000, max: 10 });
		const slots = [...container.querySelectorAll<HTMLElement>("[style*='min-width']")].map(
			(el) => el.style.minWidth,
		);
		expect(slots).toContain('5ch');
	});
});

describe('TableEmpty', () => {
	it('spans every column with the headline, explanation and action', () => {
		const { container, getByRole } = render(Empty);
		expect(container.querySelector('td')?.getAttribute('colspan')).toBe('2');
		const empty = container.querySelector('[data-slot=table-empty] div')!;
		expect(empty.textContent).toContain('No members yet');
		expect(empty.textContent).toContain('People you invite show up here.');
		expect(getByRole('button', { name: 'Invite' })).toBeTruthy();
	});

	it("holds its rows of height from the cells' own padding and borders", () => {
		const { container, unmount } = render(Empty);
		const hold = container.querySelector<HTMLElement>('[data-slot=table-empty] div')!;
		expect(hold.style.getPropertyValue('--table-empty-rows')).toBe('3');
		expect(hold.className).toContain(
			'min-h-[calc(var(--table-empty-rows)*(1lh+2*var(--table-cell-py)+1px))]',
		);
		// Cells and the empty state read the same variable, set per ladder step.
		expect(container.querySelector('table')!.className).toContain('[--table-cell-py:--spacing(2)]');
		expect(container.querySelector('th')!.className).toContain('py-(--table-cell-py)');
		unmount();
		const compact = render(Empty, { size: 'compact' }).container;
		expect(compact.querySelector('table')!.className).toContain('[--table-cell-py:5px]');
	});
});

describe('shortcut caps platform', () => {
	// PENDING(command-menu): registry/default/command-menu and the docs site settings are not
	// ported yet. The hydration case also needs an SSR harness.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('draws the platform the server was told, ⌘ by default', () => {});
	// PENDING(command-menu)
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('hydrates a Windows render with no mismatch and no swap', () => {});
	// PENDING(command-menu)
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('reads the platform hint first, the user agent otherwise', () => {});
});

describe("no results keeps the last results' height", () => {
	// PENDING(command-menu)
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('CommandMenu', () => {});

	describe.each([['base', Frameworks]] as const)('%s Combobox', (_name, Frameworks) => {
		// Svelte: BOX_HEIGHT's stub is scoped to this block, the only ported case that reads it.
		const boxProps = ['offsetHeight', 'clientHeight'] as const;
		let saved: (PropertyDescriptor | undefined)[] = [];
		beforeEach(() => {
			saved = boxProps.map(
				(p) =>
					Object.getOwnPropertyDescriptor(HTMLElement.prototype, p) ??
					Object.getOwnPropertyDescriptor(Element.prototype, p),
			);
			for (const p of boxProps) {
				Object.defineProperty(HTMLElement.prototype, p, {
					configurable: true,
					get: () => BOX_HEIGHT,
				});
			}
		});
		afterEach(() => {
			boxProps.forEach((p, i) => {
				delete (HTMLElement.prototype as unknown as Record<string, unknown>)[p];
				const d = saved[i];
				if (d && !Object.getOwnPropertyDescriptor(Element.prototype, p))
					Object.defineProperty(HTMLElement.prototype, p, d);
			});
		});

		it('floors the popup while nothing matches', async () => {
			const { getByRole, findByRole } = render(Frameworks);
			const input = getByRole('combobox');
			input.focus();
			await fireEvent.keyDown(input, { key: 'ArrowDown' });
			await fireEvent.input(input, { target: { value: 'n' } });
			const option = await findByRole('option', { name: 'Next.js' });
			const surface = option.closest<HTMLElement>('[data-slot="scroll-area"]')!.parentElement!;
			expect(surface.style.minHeight).toBe('');
			await fireEvent.input(input, { target: { value: 'zzz' } });
			await tick();
			expect(surface.style.minHeight).toBe(`${BOX_HEIGHT}px`);
			// The empty list gives up its flex-1 so ComboboxEmpty centers in the floor.
			expect(surface.querySelector('[data-slot="scroll-area"]')!.className).toContain(
				'[&:not(:has([role=option]))]:flex-none',
			);
			await fireEvent.input(input, { target: { value: 're' } });
			await tick();
			expect(surface.style.minHeight).toBe('');
		});
	});

	describe('base searchable Dropdown', () => {
		// PENDING(dropdown): registry/base/dropdown is not ported yet.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip("floors the rows' box while nothing matches", () => {});
	});
});

describe('InputMessage file remove', () => {
	async function attach() {
		const view = render(FileRemove);
		return waitFor(() => view.getByRole('button', { name: 'Remove notes.pdf' }));
	}

	it('takes no taps while hidden on hover devices', async () => {
		const remove = await attach();
		expect(remove.className).toContain('pointer-events-none');
		expect(remove.className).toContain('opacity-0');
		expect(remove.className).toContain('group-hover/tile:pointer-events-auto');
	});

	it('stays visible on touch, where there is no hover to reveal it', async () => {
		hoverNone = true;
		const remove = await attach();
		await waitFor(() => expect(remove.className).toContain('opacity-100'));
		expect(remove.className).not.toContain('pointer-events-none');
	});
});
