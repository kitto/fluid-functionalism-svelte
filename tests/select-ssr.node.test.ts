// @vitest-environment node
/**
 * Svelte: no upstream case. Upstream's Select walks its children for the items' labels before
 * anything renders, so the server markup's trigger already shows an initial value's label. The
 * port's collecting pass has to run before the trigger for the same markup.
 */
import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import SelectDemo from './fixtures/select/SelectDemo.svelte';

const trigger = (body: string) => body.match(/<button[^>]*role="combobox"[\s\S]*?<\/button>/)?.[0];

describe('Select server render', () => {
	it("shows a controlled value's label in the trigger", () => {
		const { body } = render(SelectDemo, { props: { value: 'banana' } });
		expect(trigger(body)).toContain('Banana');
		expect(trigger(body)).not.toContain('Pick a fruit');
	});

	it("shows a default value's label in the trigger", () => {
		const { body } = render(SelectDemo, { props: { defaultValue: 'lemon' } });
		expect(trigger(body)).toContain('Lemon');
	});

	it('draws the items only in the popup, which is closed', () => {
		const { body } = render(SelectDemo, { props: { value: 'banana' } });
		expect(body).not.toContain('Apple');
		expect(body).not.toContain('Sweet');
	});
});
