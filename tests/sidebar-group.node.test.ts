// Svelte only: a closed collapsible group renders closed in server-rendered HTML, with no
// measurement to go on.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';

import GroupDemo from './fixtures/sidebar/GroupDemo.svelte';

describe('collapsible SidebarGroup on the server', () => {
	it('renders a closed group folded to zero height', () => {
		const { body } = render(GroupDemo, { props: { defaultOpen: false } });
		expect(body).toMatch(/aria-expanded="false"/);
		expect(body).toMatch(/aria-hidden="true"[^>]*class="[^"]*\bh-0\b/);
	});

	it('renders an open group unfolded', () => {
		const { body } = render(GroupDemo, { props: {} });
		expect(body).toMatch(/aria-expanded="true"/);
		expect(body).not.toMatch(/\bh-0\b/);
	});
});
