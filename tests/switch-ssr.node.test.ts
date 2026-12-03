// @vitest-environment node
/**
 * Svelte: no upstream case. Motion renders the thumb's style into the server markup; the port
 * places the thumb from an attachment, which runs only after mount, so the resting geometry
 * has to be in the markup too or the thumb paints at zero size until hydration.
 */
import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import { Switch } from '../registry/base/switch/index.js';

describe('base Switch server render', () => {
	it('renders the thumb at its resting size and place', () => {
		const { body } = render(Switch, {
			props: { label: 'Wi-Fi', checked: true, onToggle: () => {} },
		});
		const thumb = body.match(
			/<span[^>]*data-slot="switch-thumb"[^>]*>|<span[^>]*class="absolute top-0 left-0[^"]*"[^>]*>/,
		)?.[0];
		expect(thumb).toBeDefined();
		expect(thumb).toMatch(/style="[^"]*width: \d+(\.\d+)?px/);
		expect(thumb).toMatch(/height: \d+(\.\d+)?px/);
		expect(thumb).toMatch(/transform: translateX\(\d+(\.\d+)?px\) translateY\(\d+(\.\d+)?px\)/);
	});
});
