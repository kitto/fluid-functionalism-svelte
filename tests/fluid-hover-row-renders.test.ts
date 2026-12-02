// Ported from mickadesign/fluid-functionalism tests/fluid-hover-row-renders.test.tsx @ 1f716642
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import type { UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';
import SelectList from './fixtures/fluid-hover/SelectList.svelte';

// Rows read the highlighted index through `activeStore` + `useFluidHoverSelect`,
// so a hover change re-renders the row it left and the row it reached, not
// every row in the list. Table's dividers follow the fill's live box straight
// on the DOM, so they cost no renders at all. The accordion's per-frame remeasure (while a panel's
// height springs) re-renders the group's overlays, never its items.
//
// Svelte: there is no Profiler and no component re-render. A row's "render" is a run of an effect
// over the value the row renders from (`lit`), logged per row id: the same question (which rows
// does a highlight change touch) asked of Svelte's fine-grained updates. Upstream mocks
// motion/react's motion.div to capture `onUpdate`; that mock belongs to the Table and
// AccordionGroup tests, which wait on those units.

let frames: Map<number, FrameRequestCallback>;
let nextFrame: number;
let shift: number;
const flushFrames = () =>
	flushSync(() => {
		// A pass can schedule another (the remeasure retry), so drain.
		for (let guard = 0; guard < 10 && frames.size > 0; guard++) {
			const pending = [...frames.values()];
			frames.clear();
			pending.forEach((callback) => callback(0));
		}
	});

beforeEach(() => {
	frames = new Map();
	nextFrame = 0;
	shift = 0;
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
		frames.set(++nextFrame, callback);
		return nextFrame;
	});
	vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
	vi.stubGlobal(
		'ResizeObserver',
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
	vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(36);
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
		new DOMRect(0, 0, 200, 36),
	);
	// Every element sits at its data-top, plus `shift`: bumping it moves the
	// whole layout, as a panel springing open above would.
	vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(
		function (this: HTMLElement) {
			return Number(this.dataset.top ?? 0) + shift;
		},
	);
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

/** Renders per row id, reset between steps. */
function useRenderLog() {
	const renders = new Map<string, number>();
	const onRender = (id: string) => renders.set(id, (renders.get(id) ?? 0) + 1);
	const rendered = () => [...renders.keys()].sort();
	const reset = () => renders.clear();
	return { onRender, rendered, reset };
}

describe('useFluidHoverSelect', () => {
	it('re-renders only the rows a highlight change touches (fluid)', async () => {
		const log = useRenderLog();
		let hover!: UseFluidHoverReturn;
		const expose = (h: UseFluidHoverReturn) => (hover = h);
		const setActive = (index: number | null) => flushSync(() => hover.setActiveIndex(index));
		const { container, rerender } = render(SelectList, {
			count: 20,
			expose,
			onRender: log.onRender,
		});
		flushFrames();

		log.reset();
		setActive(3);
		expect(log.rendered()).toEqual(['row-03']);
		expect(container.querySelector('[data-lit]')?.getAttribute('data-row')).toBe('3');

		log.reset();
		setActive(4);
		expect(log.rendered()).toEqual(['row-03', 'row-04']);

		log.reset();
		setActive(null);
		expect(log.rendered()).toEqual(['row-04']);
		expect(container.querySelector('[data-lit]')).toBeNull();

		// A row that mounts while the highlight already sits on it reads the
		// store on its first render.
		setActive(20);
		await rerender({ count: 21, expose, onRender: log.onRender });
		flushFrames();
		expect(container.querySelector('[data-lit]')?.getAttribute('data-row')).toBe('20');
	});

	// PENDING(standard): registry/standard/hooks/use-fluid-hover is not ported yet.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('re-renders only the rows a highlight change touches (standard)', () => {});
});

describe('Table', () => {
	// PENDING(table): registry/default/table is not ported yet.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('lights the hovered row, re-rendering only the rows it leaves and reaches', () => {});

	// PENDING(table): registry/default/table is not ported yet, and needs FluidHoverHighlight's
	// `onFrame`.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip("hides a row's border only once the highlight's fill covers it", () => {});
});

describe('AccordionGroup', () => {
	// PENDING(accordion): registry/base/accordion is not ported yet. The radix flavor is not ported.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip("keeps its items still while a panel's height springs (base)", () => {
		void shift;
	});
});
