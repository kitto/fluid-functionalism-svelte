// Ported from mickadesign/fluid-functionalism tests/button-render.test.tsx @ 6c7bfa59
/**
 * Button accepts both ways of rendering as another element: Radix's
 * `asChild` and Base UI's `render`. The shadcn CLI rewrites `asChild` to
 * `render` (plus `nativeButton={false}`) when it installs into a Base UI
 * project, so components that pass a link to Button (BannerAction's `href`)
 * must come out the same either way, in both flavors.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import RenderLink from './fixtures/button/RenderLink.svelte';

// Svelte: only the Base UI flavor is ported. A component cannot clone its children, so
// `asChild` is spelled as a `render` snippet that spreads the props it gets onto its own element
// (see DIVERGENCES.md); `render={<a href />}` is `render="a" href=…`. The fixture holds each
// spelling.

describe.each([['base']])('%s Button', () => {
	it('renders a plain link with asChild', () => {
		const { container } = render(RenderLink, { mode: 'snippet' });
		const link = container.querySelector('a');
		expect(link?.getAttribute('href')).toBe('/docs');
		expect(link?.textContent).toContain('Read the docs');
		expect(container.querySelector('button')).toBeNull();
	});

	it('renders the same plain link with render and nativeButton', () => {
		const { container } = render(RenderLink, { mode: 'tag' });
		const link = container.querySelector('a');
		expect(link?.getAttribute('href')).toBe('/docs');
		expect(link?.textContent).toContain('Read the docs');
		expect(container.querySelector('button')).toBeNull();
		// No Base UI button semantics bolted onto the link, and the parity prop
		// never reaches the DOM.
		expect(link?.getAttribute('role')).toBeNull();
		expect(link?.hasAttribute('nativebutton')).toBe(false);
		expect(link?.hasAttribute('nativeButton')).toBe(false);
	});

	it("keeps the render element's own children when Button has none", () => {
		const { container } = render(RenderLink, { mode: 'snippet-own-children' });
		const link = container.querySelector('a');
		expect(link?.getAttribute('href')).toBe('/docs');
		expect(link?.textContent).toContain('Read the docs');
	});

	it('still renders a native button by default', () => {
		const { container } = render(RenderLink, { mode: 'plain' });
		expect(container.querySelector('button')?.textContent).toContain('Save');
	});
});
