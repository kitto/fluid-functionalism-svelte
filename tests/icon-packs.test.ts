// Svelte: our own test, no upstream counterpart. Upstream's icon packs are React adapters checked by
// its type checker; ours call each library's Svelte component with mapped props, so this checks that
// every slot of every pack draws its library's glyph and that the shared props reach the `<svg>`.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { defaultIcons, type IconName } from '#lib/icon-context/index.js';
import { tablerIcons } from '#lib/icons-tabler/index.js';
import { phosphorIcons } from '#lib/icons-phosphor/index.js';
import { hugeiconsIcons } from '#lib/icons-hugeicons/index.js';
import Slot from './fixtures/icons/Slot.svelte';

afterEach(cleanup);

const svgOf = (container: HTMLElement) => container.querySelector('[data-testid="slot"] > svg')!;
const slots = Object.keys(defaultIcons) as IconName[];

describe('icon packs', () => {
	it('fill every slot', () => {
		for (const icons of [tablerIcons, phosphorIcons, hugeiconsIcons]) {
			expect(Object.keys(icons).sort()).toEqual([...slots].sort());
		}
	});

	it.each([
		['tabler', tablerIcons],
		['phosphor', phosphorIcons],
		['hugeicons', hugeiconsIcons],
	] as const)('%s draws an svg in every slot', (_, icons) => {
		for (const name of slots) {
			const { container, unmount } = render(Slot, { icons, name, size: 20, class: 'probe' });
			const svg = svgOf(container);
			expect(svg, `${name}`).not.toBeNull();
			expect(svg.getAttribute('width'), `${name}`).toBe('20');
			expect(svg.getAttribute('class'), `${name}`).toContain('probe');
			unmount();
		}
	});

	it('tabler maps strokeWidth to its stroke, live', async () => {
		const { container, rerender } = render(Slot, {
			icons: tablerIcons,
			name: 'x',
			strokeWidth: 1.5,
		});
		const svg = svgOf(container);
		expect(svg.getAttribute('class')).toContain('tabler-icon-x');
		expect(svg.getAttribute('stroke-width')).toBe('1.5');
		await rerender({ strokeWidth: 2 });
		expect(svgOf(container).getAttribute('stroke-width')).toBe('2');
	});

	it('phosphor picks a weight from strokeWidth and mirrors the right-hand sidebar', async () => {
		const { container, rerender } = render(Slot, {
			icons: phosphorIcons,
			name: 'panel-right',
			strokeWidth: 1.5,
			class: 'probe',
		});
		const light = svgOf(container).innerHTML;
		expect(svgOf(container).getAttribute('class')).toBe('-scale-x-100 probe');
		await rerender({ strokeWidth: 2 });
		expect(svgOf(container).innerHTML).not.toBe(light);
	});

	it('hugeicons forwards strokeWidth and keeps Lucide for play and pause', () => {
		const { container, unmount } = render(Slot, {
			icons: hugeiconsIcons,
			name: 'x',
			strokeWidth: 1.5,
		});
		expect(svgOf(container).innerHTML).toContain('stroke-width="1.5"');
		unmount();
		expect(hugeiconsIcons.play).toBe(defaultIcons.play);
		expect(hugeiconsIcons.pause).toBe(defaultIcons.pause);
	});
});
