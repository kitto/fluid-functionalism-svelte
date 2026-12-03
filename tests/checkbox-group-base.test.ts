// Ported from mickadesign/fluid-functionalism tests/checkbox-group-base.test.tsx @ 6c7bfa59
/**
 * Base UI checkbox group: a click on the square toggles its row exactly once.
 * Base UI replays a click on the square onto its hidden input, which sits
 * inside the row, so the row and the primitive's change handler could both
 * see it. With a functional updater the two toggles cancel out and the
 * square looks dead; a closure updater would hide the bug.
 */
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, expect, it } from 'vitest';
import Settings from './fixtures/choice/Settings.svelte';

afterEach(cleanup);

function setup() {
	const view = render(Settings);
	// The row is the accessible checkbox; the primitive inside it is aria-hidden.
	const row = view.getByRole('checkbox', { name: 'Push' });
	const square = row.querySelector<HTMLElement>('span[role="checkbox"]')!;
	return { row, square };
}

it('checks and unchecks the item from the square', async () => {
	const { row, square } = setup();
	expect(square).not.toBeNull();

	await fireEvent.click(square);
	expect(row.getAttribute('aria-checked')).toBe('true');

	await fireEvent.click(square);
	expect(row.getAttribute('aria-checked')).toBe('false');
});

it('checks the item from the row, as before', async () => {
	const { row } = setup();
	await fireEvent.click(row);
	expect(row.getAttribute('aria-checked')).toBe('true');
});
