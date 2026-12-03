// Svelte-only: React sets a forwarded ref back to null when the component unmounts.
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { expect, it, vi } from 'vitest';
import RefUnmount from './fixtures/dropdown/RefUnmount.svelte';

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

it('clears a bound ref when the inline Dropdown unmounts', async () => {
	const onRef = vi.fn();
	const { getByRole } = render(RefUnmount, { onRef });
	await tick();
	expect(onRef).toHaveBeenLastCalledWith(getByRole('group'));
	await fireEvent.click(getByRole('button', { name: 'Remove' }));
	await tick();
	expect(onRef).toHaveBeenLastCalledWith(null);
});
