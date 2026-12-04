// Ours: upstream has no Card test. These pin what registry/default/card.tsx promises: the group
// numbers its cards and draws the dividers between them, a clickable card is one stretched
// target, and an inline card puts its image ahead of a column of the rest.
import { render, screen } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import CardDemo from './fixtures/card/CardDemo.svelte';
import WrappedCards from './fixtures/card/WrappedCards.svelte';

const cards = () => [...document.querySelectorAll<HTMLElement>('[data-slot="card"]')];
const indices = () => cards().map((card) => card.dataset.fluidHoverIndex);
const titles = () =>
	cards().map(
		(card) => card.querySelector('[data-slot="card-title"] span:last-child')?.textContent,
	);
// The hairline toward the card below.
const hasBottom = (card: HTMLElement) => !!card.querySelector(':scope > span.bottom-0.inset-x-0');

describe('CardGroup', () => {
	it('numbers its cards in order', () => {
		render(CardDemo);
		expect(indices()).toEqual(['0', '1', '2', '3']);
	});

	it('numbers only its own cards, not one nested inside a card', () => {
		render(CardDemo, { nested: true, orientation: 'inline' });
		const outer = cards().filter(
			(card) => card.parentElement?.closest('[data-slot="card"]') === null,
		);
		expect(outer.map((card) => card.dataset.fluidHoverIndex)).toEqual(['0', '1', '2', '3']);
		expect(outer.map(hasBottom)).toEqual([true, true, true, false]);
	});

	// Upstream numbers the group's direct children, so a card inside a wrapper element gets no
	// place of its own.
	it('numbers only the cards placed directly in the group', async () => {
		render(WrappedCards);
		await tick();
		expect(indices()).toEqual([undefined, undefined, '0']);
		expect(cards().map(hasBottom)).toEqual([false, false, false]);
	});

	it('numbers them again when they move', async () => {
		const { rerender } = render(CardDemo);
		await rerender({ titles: ['Four', 'One', 'Three'] });
		await tick();
		expect(titles()).toEqual(['Four', 'One', 'Three']);
		expect(indices()).toEqual(['0', '1', '2']);
	});

	it('draws a hairline under every card but the last', () => {
		render(CardDemo, { orientation: 'inline' });
		expect(cards().map(hasBottom)).toEqual([true, true, true, false]);
	});

	it('drops the hairlines that touch the selected card', () => {
		render(CardDemo, { orientation: 'inline', selected: 1 });
		expect(cards().map(hasBottom)).toEqual([false, false, true, false]);
		expect(cards()[1]).toHaveAttribute('data-selected');
		expect(screen.getByRole('button', { name: 'Two' })).toHaveAttribute('aria-pressed', 'true');
	});

	it('draws no hairlines between separated tiles', () => {
		render(CardDemo, { separated: true });
		expect(cards().some(hasBottom)).toBe(false);
	});

	it('draws the vertical hairline between grid columns, a pixel short where they cross', () => {
		render(CardDemo, { columns: 2 });
		const right = (card: HTMLElement) => card.querySelector(':scope > span.right-0.w-px');
		expect(right(cards()[0])).toHaveClass('bottom-px');
		expect(right(cards()[1])).toBeNull();
		expect(right(cards()[2])).toHaveClass('bottom-0');
	});
});

describe('Card', () => {
	it('is one stretched button named by its label', async () => {
		const onpick = vi.fn();
		render(CardDemo, { onpick });
		await userEvent.click(screen.getByRole('button', { name: 'Three' }));
		expect(onpick).toHaveBeenCalledWith('Three');
	});

	it('has no stretched target when it is not clickable', () => {
		render(CardDemo, { clickable: false });
		expect(screen.queryByRole('button', { name: 'One' })).toBeNull();
	});

	it('draws a stacked image in place, ahead of the header', () => {
		render(CardDemo, { image: true });
		const card = cards()[0];
		const image = card.querySelector('[data-slot="card-image"]')!;
		expect(card.querySelectorAll('[data-slot="card-image"]')).toHaveLength(1);
		expect(image).toHaveClass('aspect-[16/9]');
		expect(
			image.compareDocumentPosition(card.querySelector('[data-slot="card-header"]')!) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	it('puts an inline image ahead of a centred column holding the rest', () => {
		render(CardDemo, { image: true, orientation: 'inline' });
		const card = cards()[0];
		expect(card.querySelectorAll('[data-slot="card-image"]')).toHaveLength(1);
		const image = card.querySelector('[data-slot="card-image"]')!;
		expect(image).toHaveClass('size-40');
		const column = image.nextElementSibling!;
		expect(column).toHaveClass('flex-col', 'justify-center');
		expect(column.querySelector('[data-slot="card-header"]')).toHaveClass('min-w-0');
		expect(column.querySelector('[data-slot="card-footer"]')).toHaveClass('flex-wrap');
	});

	it('draws a stacked image from the image prop ahead of the header', () => {
		render(CardDemo, { imageProp: true });
		const card = cards()[0];
		const images = card.querySelectorAll('[data-slot="card-image"]');
		expect(images).toHaveLength(1);
		expect(images[0]).toHaveClass('aspect-[16/9]');
		expect(
			images[0].compareDocumentPosition(card.querySelector('[data-slot="card-header"]')!) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	it('lays an inline card out around the image prop', () => {
		render(CardDemo, { imageProp: true, orientation: 'inline' });
		const card = cards()[0];
		expect(card.querySelectorAll('[data-slot="card-image"]')).toHaveLength(1);
		const image = card.querySelector('[data-slot="card-image"]')!;
		expect(image).toHaveClass('size-40');
		const column = image.nextElementSibling!;
		expect(column).toHaveClass('flex-col', 'justify-center');
		expect(column.querySelector('[data-slot="card-footer"]')).toHaveClass('flex-wrap');
	});

	it('lays its parts out as its own children when there is no inline image', () => {
		render(CardDemo, { orientation: 'inline' });
		const header = cards()[0].querySelector('[data-slot="card-header"]')!;
		expect(header.parentElement).toHaveClass('contents');
		expect(header).toHaveClass('flex-1');
	});
});
