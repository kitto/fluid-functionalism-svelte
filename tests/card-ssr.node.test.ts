// @vitest-environment node
/**
 * Svelte: no upstream case. Upstream's Card scans its children for a CardImage before it
 * renders; a Svelte CardImage can only announce itself once it initializes, after the card's
 * markup is written. Card's `image` prop is known up front, so server-rendered HTML already
 * holds the inline layout (DIVERGENCES.md).
 */
import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import CardDemo from './fixtures/card/CardDemo.svelte';

const firstCard = (body: string) => {
	const start = body.indexOf('data-slot="card"');
	const next = body.indexOf('data-slot="card"', start + 1);
	return body.slice(start, next === -1 ? undefined : next);
};

describe('Card server render', () => {
	it('lays an inline card out around its image prop', () => {
		const { body } = render(CardDemo, { props: { imageProp: true, orientation: 'inline' } });
		const card = firstCard(body);
		const image = card.indexOf('data-slot="card-image"');
		const header = card.indexOf('data-slot="card-header"');
		expect(image).toBeGreaterThan(-1);
		expect(image).toBeLessThan(header);
		expect(card).toMatch(/class="flex min-w-0 flex-1 flex-col justify-center gap-2/);
	});

	it('draws a stacked image prop ahead of the header', () => {
		const { body } = render(CardDemo, { props: { imageProp: true } });
		const card = firstCard(body);
		const image = card.indexOf('data-slot="card-image"');
		expect(image).toBeGreaterThan(-1);
		expect(image).toBeLessThan(card.indexOf('data-slot="card-header"'));
	});
});
