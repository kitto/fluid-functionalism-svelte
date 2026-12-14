// Ported from mickadesign/fluid-functionalism tests/sidebar-hover.test.tsx @ d26eb157
// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { flushSync, tick } from 'svelte';

// Inspect the animation's start and destination without running a spring in
// jsdom. The sidebar, row registration, measurement and hover hook stay real.
// Svelte: the adapter's `motion` attachment is swapped for a probe that stamps the props, and
// `presence` exits at once, as upstream's AnimatePresence mock.
vi.mock('#lib/motion/index.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('#lib/motion/index.js')>();
	const { probeMotion } = await import('./fixtures/sidebar/motion-probe.svelte.js');
	return {
		...actual,
		useReducedMotion: () => () => false,
		motion: probeMotion,
		presence: () => ({}),
	};
});

import MenuDemo from './fixtures/sidebar/MenuDemo.svelte';

let frames: Map<number, FrameRequestCallback>;
let nextFrame: number;
// Svelte: frames run, then the effects they scheduled, then the probe's microtasks.
const flushFrame = async () => {
	const pending = [...frames.values()];
	frames.clear();
	pending.forEach((callback) => callback(0));
	flushSync();
	await tick();
};

beforeEach(() => {
	frames = new Map();
	nextFrame = 0;
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
		frames.set(++nextFrame, callback);
		return nextFrame;
	});
	vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
	// Supply layout boxes, which jsdom does not calculate.
	vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
	vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(36);
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
		new DOMRect(0, 0, 200, 36),
	);
	vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(
		function (this: HTMLElement) {
			return Number(this.dataset.top ?? 0);
		},
	);
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

it('starts each sidebar hover session at the pointer, even with another route active', async () => {
	const { container, getByRole } = render(MenuDemo, {
		rows: [
			{ label: 'Accordion', top: 40 },
			{ label: 'Button', top: 80 },
			{ label: 'Carousel Dot', top: 120, active: true },
		],
	});
	await flushFrame();
	const menu = getByRole('list', { name: 'Components' });
	const overlay = () =>
		container.querySelector<HTMLElement>('[data-slot="fluid-hover-highlight"]')!;
	// Over a row: only the item under the pointer lights.
	const row = (y: number) =>
		[...menu.querySelectorAll<HTMLElement>('[data-top]')].find(
			(el) => Number(el.dataset.top) === y - 10,
		)!;
	const moveTo = async (y: number) => {
		await fireEvent.mouseMove(row(y), { clientX: 10, clientY: y });
		await flushFrame();
	};
	const start = (el: HTMLElement) => JSON.parse(el.dataset.start!);
	const target = (el: HTMLElement) => JSON.parse(el.dataset.target!);

	expect(overlay()).toBeNull();
	expect(container.querySelector('.bg-active')).not.toBeNull();
	await fireEvent.mouseEnter(menu);
	await moveTo(50);
	const first = overlay();
	expect(start(first)).toMatchObject({ y: 40, opacity: 0 });
	expect(target(first)).toMatchObject({ y: 40, opacity: 1 });

	await moveTo(90);
	expect(overlay()).toBe(first);
	expect(target(first)).toMatchObject({ y: 80 });

	await fireEvent.mouseLeave(menu);
	await tick();
	expect(overlay()).toBeNull();
	await fireEvent.mouseEnter(menu);
	await moveTo(90);
	expect(overlay()).not.toBe(first);
	expect(start(overlay())).toMatchObject({ y: 80, opacity: 0 });
});

it('puts the highlight out over empty space, and fades it in where it lands next', async () => {
	const { container, getByRole } = render(MenuDemo, {
		rows: [
			{ label: 'Accordion', top: 40 },
			{ label: 'Button', top: 80 },
		],
	});
	await flushFrame();
	const menu = getByRole('list', { name: 'Components' });
	const overlay = () => container.querySelector<HTMLElement>('[data-slot="fluid-hover-highlight"]');
	const button = (top: string) => menu.querySelector<HTMLElement>(`[data-top="${top}"]`)!;

	await fireEvent.mouseEnter(menu);
	await fireEvent.mouseMove(button('40'), { clientX: 10, clientY: 50 });
	await flushFrame();
	expect(overlay()).not.toBeNull();

	// The menu itself, between or past the rows: nothing lit.
	await fireEvent.mouseMove(menu, { clientX: 10, clientY: 75 });
	await flushFrame();
	expect(overlay()).toBeNull();

	// Back on a row: a new session, fading in on that row.
	await fireEvent.mouseMove(button('80'), { clientX: 10, clientY: 90 });
	await flushFrame();
	expect(JSON.parse(overlay()!.dataset.start!)).toMatchObject({ y: 80, opacity: 0 });
});

it('springs the active background to a new row, snaps it when only its row moves', async () => {
	const rows = (extra: boolean, active: string) => [
		...(extra ? [{ label: 'New', top: 40 }] : []),
		...['Accordion', 'Button', 'Card'].map((label, i) => ({
			label,
			top: 40 * (i + (extra ? 2 : 1)),
			active: label === active,
		})),
	];
	const { container, rerender } = render(MenuDemo, { rows: rows(false, 'Button') });
	await flushFrame();
	const active = () => container.querySelector<HTMLElement>('.bg-active')!;
	const target = () => JSON.parse(active().dataset.target!);
	const springs = () => JSON.parse(active().dataset.transition!).duration !== 0;
	expect(target()).toMatchObject({ top: 80 });

	// A row lands above: the active row itself moved, so the background snaps.
	await rerender({ rows: rows(true, 'Button') });
	await flushFrame();
	expect(target()).toMatchObject({ top: 120 });
	expect(springs()).toBe(false);

	// The selection moves: a different row, so the background glides.
	await rerender({ rows: rows(true, 'Card') });
	await flushFrame();
	expect(target()).toMatchObject({ top: 160 });
	expect(springs()).toBe(true);
});
