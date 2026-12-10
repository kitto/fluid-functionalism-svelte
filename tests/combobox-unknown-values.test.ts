// Ported from mickadesign/fluid-functionalism tests/combobox-unknown-values.test.tsx @ d26eb157
// Svelte: only the Base UI flavor is ported. jsdom's ResizeObserver, scrollIntoView and
// matchMedia stubs: matchMedia is in vitest-setup.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import Multiple from './fixtures/combobox/Multiple.svelte';

afterEach(cleanup);

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};

describe.each([['base']] as const)('%s Combobox multiple values', () => {
	async function setup(initial: string[]) {
		const calls: string[][] = [];
		const utils = render(Multiple, { initial, calls });
		const input = utils.getByRole('combobox');
		input.focus();
		await fireEvent.keyDown(input, { key: 'ArrowDown' });
		await tick();
		const click = async (label: string) => {
			const option = await utils.findByRole('option', { name: label });
			await fireEvent.click(option);
			await tick();
		};
		return { calls, click };
	}

	it('pick keeps ids that have no item', async () => {
		const { calls, click } = await setup(['ghost', 'a']);
		await click('Beta');
		expect(calls.at(-1)).toEqual(['ghost', 'a', 'b']);
	});

	it('deselect keeps ids that have no item', async () => {
		const { calls, click } = await setup(['ghost', 'a']);
		await click('Alpha');
		expect(calls.at(-1)).toEqual(['ghost']);
	});

	it('pick without unknown ids appends', async () => {
		const { calls, click } = await setup(['a']);
		await click('Beta');
		expect(calls.at(-1)).toEqual(['a', 'b']);
	});

	it('deselect without unknown ids removes only that id', async () => {
		const { calls, click } = await setup(['a', 'b']);
		await click('Alpha');
		expect(calls.at(-1)).toEqual(['b']);
	});
});
