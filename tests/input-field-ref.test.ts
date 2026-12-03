// Svelte-only: React sets a forwarded ref back to null when the component unmounts.
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { expect, it, vi } from 'vitest';
import RefUnmount from './fixtures/input-group/RefUnmount.svelte';

it('clears a bound ref when the InputField unmounts', async () => {
	const onRef = vi.fn();
	const { getByRole } = render(RefUnmount, { onRef });
	await tick();
	expect(onRef.mock.lastCall?.[0]).toBeInstanceOf(HTMLElement);
	await fireEvent.click(getByRole('button', { name: 'Remove' }));
	await tick();
	expect(onRef).toHaveBeenLastCalledWith(null);
});
