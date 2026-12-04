// Svelte only: upstream reads a row's leading text out of its children. A snippet can't be read,
// so a snippet that renders only text becomes the label once it mounts; these pin that.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';

import LabelDemo from './fixtures/sidebar/LabelDemo.svelte';

afterEach(cleanup);

const visibleLabel = (button: HTMLElement) =>
	[...button.querySelectorAll<HTMLElement>('.truncate')].filter(
		(el) => el.getAttribute('aria-hidden') !== 'true' && !el.closest('[hidden]'),
	);

describe('sidebar labels from text children', () => {
	it('truncates a text-only row and gives it the active weight', async () => {
		render(LabelDemo);
		await tick();
		const button = screen.getByRole('button', { name: 'Summarise the Q3 board deck' });
		const [label] = visibleLabel(button);
		expect(label.textContent?.trim()).toBe('Summarise the Q3 board deck');
		expect(label.style.fontVariationSettings).not.toBe('');
		// The ghost reserves the heaviest weight's width.
		expect(button.querySelector('[aria-hidden="true"].invisible')?.textContent?.trim()).toBe(
			'Summarise the Q3 board deck',
		);
	});

	it('follows the text when it changes', async () => {
		const { rerender } = render(LabelDemo);
		await tick();
		await rerender({ text: 'Postgres 16 plan' });
		await new Promise((resolve) => setTimeout(resolve, 0));
		const button = screen.getByRole('button', { name: 'Postgres 16 plan' });
		expect(visibleLabel(button)[0].textContent?.trim()).toBe('Postgres 16 plan');
	});

	it('puts elements after a label prop as siblings', async () => {
		render(LabelDemo);
		await tick();
		const button = screen.getByRole('button', { name: /Agents/ });
		const chevron = screen.getByTestId('chevron');
		expect(visibleLabel(button)[0].textContent?.trim()).toBe('Agents');
		expect(chevron.parentElement).toBe(button);
	});

	it('leaves element children as the row content', async () => {
		render(LabelDemo);
		await tick();
		const avatar = screen.getByTestId('avatar');
		expect(avatar.closest('[hidden]')).toBeNull();
		expect(avatar.parentElement?.className).toContain('flex-1');
	});

	it('truncates a group label given as text', async () => {
		render(LabelDemo);
		await tick();
		const label = screen.getByRole('button', { name: 'Threads' });
		const [text] = visibleLabel(label);
		expect(text.textContent).toBe('Threads');
	});
});
