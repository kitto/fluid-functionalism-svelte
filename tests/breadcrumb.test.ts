// Ours: upstream has no Breadcrumb tests; these cover the port's own wiring (crumb text read from
// the children, `label`, the separator, `render`, the ellipsis name, the shared hover, the cut
// name's tooltip and useBreadcrumbCollapse).
import { fireEvent, render, screen } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { tick } from 'svelte';
import { beforeAll, describe, expect, it } from 'vitest';
import Trail from './fixtures/breadcrumb/Trail.svelte';
import Rendered from './fixtures/breadcrumb/Rendered.svelte';
import Collapse from './fixtures/breadcrumb/Collapse.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const labelOf = (crumb: Element) => crumb.querySelector('[data-slot=breadcrumb-label]');

describe('Breadcrumb', () => {
	it('renders the landmark and its parts', async () => {
		const { container } = render(Trail);
		await tick();
		const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
		expect(nav.dataset.slot).toBe('breadcrumb');
		expect(container.querySelector('[data-slot=breadcrumb-list]')?.tagName).toBe('OL');
		expect(container.querySelectorAll('[data-slot=breadcrumb-item]')).toHaveLength(6);
		const page = container.querySelector('[data-slot=breadcrumb-page]')!;
		expect(page.getAttribute('aria-current')).toBe('page');
		expect(page.getAttribute('role')).toBe('link');
	});

	it('puts text-only children in a label that truncates', async () => {
		render(Trail);
		await tick();
		const home = screen.getByText('Home').closest('[data-slot=breadcrumb-link]')!;
		const label = labelOf(home)!;
		expect(label.textContent).toBe('Home');
		expect(label.className).toBe('min-w-0 truncate');
	});

	it('leaves text beside an icon unwrapped, and wraps `label` after the icon', async () => {
		render(Trail);
		await tick();
		expect(labelOf(screen.getByTestId('mixed'))).toBeNull();
		const labelled = screen.getByTestId('labelled');
		const label = labelOf(labelled)!;
		expect(label.textContent).toBe('Website');
		expect(label.previousElementSibling?.tagName.toLowerCase()).toBe('svg');
	});

	it('follows a label whose text changes', async () => {
		const { rerender } = render(Trail);
		await tick();
		await rerender({ long: true });
		await tick();
		expect(labelOf(screen.getByTestId('long'))?.textContent).toBe(
			'Quarterly revenue by region and product line, 2026',
		);
	});

	it('trails every crumb but the page with the chevron, text, or nothing', async () => {
		const chevron = render(Trail);
		const separators = chevron.container.querySelectorAll('[data-slot=breadcrumb-separator]');
		// Links and the button carry one; the page does not.
		expect(separators).toHaveLength(5);
		expect(separators[0].querySelector('svg')).not.toBeNull();
		chevron.unmount();
		const slash = render(Trail, { separator: '/' });
		expect(slash.container.querySelector('[data-slot=breadcrumb-separator]')?.textContent).toBe(
			'/',
		);
		slash.unmount();
		const none = render(Trail, { separator: null });
		expect(none.container.querySelector('[data-slot=breadcrumb-separator]')).toBeNull();
	});

	it('names an ellipsis-only button unless the app does', async () => {
		const unnamed = render(Trail);
		await tick();
		expect(
			unnamed.container.querySelector('[data-slot=breadcrumb-button]')?.getAttribute('aria-label'),
		).toBe('Show hidden steps');
		unnamed.unmount();
		const named = render(Trail, { ellipsisLabel: 'Show 3 hidden steps' });
		await tick();
		expect(
			named.container.querySelector('[data-slot=breadcrumb-button]')?.getAttribute('aria-label'),
		).toBe('Show 3 hidden steps');
	});

	it('renders a link as another tag or through a snippet', async () => {
		render(Rendered);
		await tick();
		const tag = screen.getByTestId('tag');
		expect(tag.tagName).toBe('SPAN');
		expect(tag.dataset.slot).toBe('breadcrumb-link');
		const snippet = screen.getByTestId('snippet');
		expect(snippet.tagName).toBe('A');
		expect(snippet.hasAttribute('data-framework')).toBe(true);
		expect(snippet.getAttribute('href')).toBe('#button');
		expect(labelOf(snippet)?.textContent).toBe('Button');
		expect(snippet.querySelector('[data-slot=breadcrumb-separator]')).not.toBeNull();
	});

	it('binds a link’s element to `ref`', async () => {
		let linkRef: HTMLElement | null = null;
		render(Trail, {
			get linkRef() {
				return linkRef;
			},
			set linkRef(value) {
				linkRef = value;
			},
		});
		await tick();
		expect(linkRef).toBe(screen.getByText('Home').closest('a'));
	});
});

describe.skipIf(isJSDOM)('Breadcrumb in a browser', () => {
	// The tests load no Tailwind: the few utilities the layout depends on, by hand.
	beforeAll(() => {
		const style = document.createElement('style');
		style.textContent = [
			'[data-slot=breadcrumb] * { box-sizing: border-box }',
			'.flex { display: flex }',
			'.inline-flex { display: inline-flex }',
			'.contents { display: contents }',
			'.flex-nowrap { flex-wrap: nowrap }',
			'.items-center { align-items: center }',
			'.min-w-0 { min-width: 0 }',
			'.shrink-0 { flex-shrink: 0 }',
			'.shrink { flex-shrink: 1 }',
			'.relative { position: relative }',
			'.whitespace-nowrap { white-space: nowrap }',
			'.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }',
			'.max-w-48 { max-width: 12rem }',
			'.px-2 { padding-inline: 8px }',
			'.gap-1\\.5 { gap: 6px }',
			'.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden }',
		].join('\n');
		document.head.append(style);
		return () => style.remove();
	});

	it('lights the crumb under the pointer, across links, buttons and the page', async () => {
		const { container } = render(Trail);
		await wait(50);
		const nav = screen.getByRole('navigation');
		const targets = container.querySelectorAll<HTMLElement>('[data-breadcrumb-target]');
		expect(targets).toHaveLength(6);
		for (const target of [targets[0], targets[1], targets[5]]) {
			const rect = target.getBoundingClientRect();
			await fireEvent.mouseEnter(nav);
			await fireEvent.mouseMove(target, {
				clientX: rect.left + rect.width / 2,
				clientY: rect.top + rect.height / 2,
			});
			await wait(20);
			expect(target.hasAttribute('data-fluid-hover-active')).toBe(true);
		}
	});

	it('shows a cut name in full in a tooltip, and not a name that fits', async () => {
		const { rerender } = render(Trail);
		await wait(50);
		// A real pointer, which opens a Tooltip that isn't held closed.
		await userEvent.hover(screen.getByTestId('long'));
		await wait(900);
		expect(document.body.textContent).not.toContain('Report Report');
		expect(document.querySelectorAll('[data-side=bottom][data-open]')).toHaveLength(0);
		await userEvent.unhover(screen.getByTestId('long'));
		await rerender({ long: true });
		await wait(50);
		const long = screen.getByTestId('long');
		expect(long.getBoundingClientRect().width).toBeLessThanOrEqual(12 * 16 + 0.5);
		long.focus();
		await fireEvent.pointerEnter(long);
		await fireEvent.mouseEnter(long);
		await fireEvent.mouseMove(long);
		await wait(900);
		expect(document.body.textContent).toContain(
			'Quarterly revenue by region and product line, 2026',
		);
	});

	it('hides middle steps while the trail is too wide, and brings them back', async () => {
		const { rerender } = render(Collapse, { width: 260 });
		await wait(100);
		const hidden = () => Number(screen.getByTestId('hidden').textContent);
		expect(hidden()).toBeGreaterThan(0);
		expect(document.querySelector('[data-slot=breadcrumb-ellipsis]')).not.toBeNull();
		// The first step, the last link and the page always stay.
		expect(hidden()).toBeLessThanOrEqual(3);
		expect(screen.getByText('Home')).toBeInTheDocument();
		expect(screen.getByText('Drafts')).toBeInTheDocument();
		await rerender({ width: 900 });
		await wait(100);
		expect(hidden()).toBe(0);
		expect(document.querySelector('[data-slot=breadcrumb-ellipsis]')).toBeNull();
	});
});
