// Ported from mickadesign/fluid-functionalism tests/field-a11y.test.tsx @ d26eb157
// Svelte: upstream runs the checkbox case for its Radix and Base UI flavors; the Radix flavor is
// out of this port's scope, so only Base UI's runs.
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { FieldError } from '#lib/components/ui/field/index.js';
import FieldLinked from './fixtures/field/FieldLinked.svelte';
import FieldClearable from './fixtures/field/FieldClearable.svelte';
import FieldCheckbox from './fixtures/field/FieldCheckbox.svelte';
import FieldGroups from './fixtures/field/FieldGroups.svelte';

afterEach(cleanup);

const describedBy = (el: HTMLElement) =>
	(el.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);

describe('Field accessibility', () => {
	it('links its description and error to the control', () => {
		render(FieldLinked);
		const ids = describedBy(screen.getByLabelText('Email'));
		expect(ids).toHaveLength(2);
		expect(document.getElementById(ids[0])?.textContent).toBe('We only send your ticket.');
		expect(document.getElementById(ids[1])?.textContent).toContain('Enter a valid email address');
	});

	it("keeps the caller's ids and drops an error once it clears", async () => {
		render(FieldClearable);
		const input = screen.getByLabelText('Name');
		expect(describedBy(input)[0]).toBe('hint');
		expect(describedBy(input)).toHaveLength(2);
		await fireEvent.click(screen.getByText('Clear'));
		// Svelte: Field re-links from a MutationObserver, a microtask after the error leaves.
		await Promise.resolve();
		expect(describedBy(input)).toEqual(['hint']);
	});

	it('describes a base checkbox, not its hidden form input', () => {
		render(FieldCheckbox);
		expect(describedBy(screen.getByRole('checkbox', { name: 'Newsletter' }))).toHaveLength(1);
	});

	it('is a group only when it has a name', () => {
		const { container } = render(FieldGroups);
		const fields = container.querySelectorAll('[data-slot=field]');
		expect(fields[0].getAttribute('role')).toBeNull();
		expect(fields[1].getAttribute('role')).toBe('group');
	});

	// Svelte: children are a snippet or nothing, so "children are false" is no children.
	it('FieldError falls back to errors when there are no children', () => {
		render(FieldError, { errors: [{ message: 'Too short' }] });
		expect(screen.getByRole('alert').textContent).toContain('Too short');
	});

	it('FieldError lets children win over errors', () => {
		render(FieldError, {
			errors: [{ message: 'Too short' }],
			children: createRawSnippet(() => ({ render: () => '<span>Pick another</span>' })),
		});
		expect(screen.getByRole('alert').textContent).toContain('Pick another');
		expect(screen.getByRole('alert').textContent).not.toContain('Too short');
	});
});
