// Ported from mickadesign/fluid-functionalism tests/fluid-hover-row-renders.test.tsx @ d26eb157
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import type { UseFluidHoverReturn } from '#lib/hooks/use-fluid-hover.svelte.js';
import SelectList from './fixtures/fluid-hover/SelectList.svelte';
import TableRows from './fixtures/table/Rows.svelte';
import AccordionGroupFixture from './fixtures/accordion/Group.svelte';

// Springs don't run in jsdom: the motion attachment animates nothing and hands its onUpdate
// to the test, which calls it the way a running animation would.
const onUpdates: ((latest: Record<string, number>) => void)[] = [];
vi.mock('#lib/motion/index.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('#lib/motion/index.js')>();
	return {
		...actual,
		motion: (props: () => import('#lib/motion/index.js').MotionProps) => () => {
			const { onUpdate } = props();
			if (typeof onUpdate === 'function') onUpdates.push(onUpdate);
		},
	};
});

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
// AccordionGroup tests. Here the motion adapter's attachment is mocked the same way: it starts
// nothing and hands its `onUpdate` to the test. A Table row's "render" is a write to the row's
// class (Svelte updates the attribute, not the component), logged by a MutationObserver.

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
	onUpdates.length = 0;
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
	/** Rows whose class was written, by id, reset between steps. */
	function useClassLog(container: HTMLElement) {
		const log = useRenderLog();
		const rows = [...container.querySelectorAll('tr')];
		const observer = new MutationObserver((records) => {
			for (const record of records) {
				const i = rows.indexOf(record.target as HTMLTableRowElement);
				if (i >= 0) log.onRender(`row-${String(i).padStart(2, '0')}`);
			}
		});
		rows.forEach((tr) => observer.observe(tr, { attributes: true, attributeFilter: ['class'] }));
		const rendered = () => {
			for (const record of observer.takeRecords()) {
				const i = rows.indexOf(record.target as HTMLTableRowElement);
				if (i >= 0) log.onRender(`row-${String(i).padStart(2, '0')}`);
			}
			return log.rendered();
		};
		return { rendered, reset: () => (observer.takeRecords(), log.reset()) };
	}

	it('lights the hovered row, re-rendering only the rows it leaves and reaches', () => {
		const { container } = render(TableRows);
		flushFrames();
		const row = (i: number) => container.querySelectorAll('tr')[i];
		const log = useClassLog(container);

		log.reset();
		fireEvent.mouseMove(row(5).querySelector('td')!);
		flushFrames();
		expect(row(5).className).toContain('is-active');
		// Borders follow the fill frame by frame (see the next test), so only
		// the lit row renders.
		expect(log.rendered()).toEqual(['row-05']);

		log.reset();
		fireEvent.mouseMove(row(6).querySelector('td')!);
		flushFrames();
		expect(row(6).className).toContain('is-active');
		expect(row(5).className).not.toContain('is-active');
		expect(log.rendered()).toEqual(['row-05', 'row-06']);
	});

	it("hides a row's border only once the highlight's fill covers it", () => {
		// Rows sit at their data-top in the viewport too, so the fill's live
		// box can be checked against each bottom border.
		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
			function (this: HTMLElement) {
				const top = this.dataset.top;
				return top === undefined
					? new DOMRect(0, 0, 200, 432)
					: new DOMRect(0, Number(top), 200, 36);
			},
		);
		const { container } = render(TableRows);
		flushFrames();
		const row = (i: number) => container.querySelectorAll('tr')[i];
		const covered = () =>
			Array.from(container.querySelectorAll('tr')).flatMap((tr, i) =>
				tr.hasAttribute('data-under-highlight') ? [i] : [],
			);
		onUpdates.length = 0;
		fireEvent.mouseMove(row(5).querySelector('td')!);
		flushFrames();
		const frame = onUpdates.at(-1)!;
		// The hover changed but the fill hasn't moved yet: no rule hides.
		expect(covered()).toEqual([]);
		// Passing over row 2: the rules on its two edges (rows 1 and 2's).
		flushSync(() => frame({ y: 72, height: 36, opacity: 1 }));
		expect(covered()).toEqual([1, 2]);
		// Arrived on row 5: the rule above it (row 4's) and its own.
		flushSync(() => frame({ y: 180, height: 36, opacity: 1 }));
		expect(covered()).toEqual([4, 5]);
		// Fading out lets them back.
		flushSync(() => frame({ y: 180, height: 36, opacity: 0.2 }));
		expect(covered()).toEqual([]);
	});
});

describe('AccordionGroup', () => {
	// Svelte: the radix flavor is not ported. An item's "render" is any write inside it (an
	// attribute, a child or text), logged by a MutationObserver per item.
	it("keeps its items still while a panel's height springs (base)", () => {
		const { container } = render(AccordionGroupFixture);
		flushFrames();
		expect(onUpdates.length).toBeGreaterThan(0);

		const log = useRenderLog();
		const items = [...container.querySelectorAll<HTMLElement>('[data-item]')];
		const observer = new MutationObserver((records) => {
			for (const record of records) {
				const item = items.find((el) => el.contains(record.target));
				if (item) log.onRender(item.dataset.item!);
			}
		});
		items.forEach((el) =>
			observer.observe(el, {
				attributes: true,
				childList: true,
				characterData: true,
				subtree: true,
			}),
		);
		const rendered = () => {
			for (const record of observer.takeRecords()) {
				const item = items.find((el) => el.contains(record.target));
				if (item) log.onRender(item.dataset.item!);
			}
			return log.rendered();
		};

		// Three frames of a spring: the layout moves each time, and each
		// frame's onUpdate makes the group re-measure every row.
		observer.takeRecords();
		log.reset();
		for (let frame = 1; frame <= 3; frame++) {
			shift = frame * 7;
			flushSync(() => onUpdates.at(-1)!({}));
			flushFrames();
		}
		expect(rendered()).toEqual([]);

		// Hover still reaches the triggers, and only the one it lands on.
		const trigger = container.querySelectorAll('button')[2];
		fireEvent.mouseMove(trigger);
		flushFrames();
		expect(rendered()).toEqual(['item-c']);
		observer.disconnect();
	});
});
