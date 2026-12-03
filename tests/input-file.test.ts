import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { Input } from '../registry/default/input/index.js';

afterEach(cleanup);

describe('Input type=file', () => {
	// Svelte: a file input can't bind its value, but upstream still hands `value` to the native
	// input, so a caller clears the selection by setting it to the empty string.
	it('clears the selection when value becomes empty', async () => {
		const { rerender } = render(Input, { type: 'file', 'aria-label': 'Upload' });
		const input = screen.getByLabelText('Upload') as HTMLInputElement;
		const writes: string[] = [];
		Object.defineProperty(input, 'value', {
			configurable: true,
			get: () => 'C:\\fakepath\\notes.txt',
			set: (next: string) => writes.push(next),
		});
		await rerender({ type: 'file', 'aria-label': 'Upload', value: '' });
		expect(writes).toEqual(['']);
	});
});
