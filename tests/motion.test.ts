// The motion adapter (registry/default/lib/motion): the same engine as upstream, driven from
// Svelte attachments and transitions.
import { render, screen } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import MotionBox from './fixtures/MotionBox.svelte';
import MotionControls from './fixtures/MotionControls.svelte';
import type { animationControls } from '#lib/motion/index.js';
import MotionExit from './fixtures/MotionExit.svelte';
import MotionInitial from './fixtures/MotionInitial.svelte';
import MotionKeys from './fixtures/MotionKeys.svelte';
import MotionLayoutId from './fixtures/MotionLayoutId.svelte';
import MotionLayoutMount from './fixtures/MotionLayoutMount.svelte';
import MotionNoInitial from './fixtures/MotionNoInitial.svelte';
import MotionReduced from './fixtures/MotionReduced.svelte';
import MotionReorder from './fixtures/MotionReorder.svelte';
import MotionStyleProp from './fixtures/MotionStyleProp.svelte';

const isJSDOM = /jsdom/.test(navigator.userAgent);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe.skipIf(isJSDOM)('motion adapter', () => {
	it('starts at `initial` and springs to `animate`', async () => {
		render(MotionBox, { x: 0 });
		const box = screen.getByTestId('box');
		expect(Number(getComputedStyle(box).opacity)).toBeLessThan(0.5);
		await wait(300);
		expect(getComputedStyle(box).opacity).toBe('1');
	});

	it('re-targets when `animate` changes', async () => {
		const { rerender } = render(MotionBox, { x: 0 });
		await wait(300);
		await rerender({ x: 40 });
		await wait(300);
		expect(screen.getByTestId('box').style.transform).toBe('translateX(40px)');
	});

	it('jumps every transform to its target under reduced motion', async () => {
		const { rerender } = render(MotionReduced, { rotateX: 0 });
		await rerender({ rotateX: 45 });
		await wait(40);
		expect(screen.getByTestId('box').style.transform).toBe('rotateX(45deg)');
	});

	it('keeps the other transforms when one changes under reduced motion', async () => {
		const { rerender } = render(MotionReduced, { rotateX: 0, x: 20 });
		await rerender({ rotateX: 45, x: 20 });
		await wait(40);
		expect(screen.getByTestId('box').style.transform).toBe('translateX(20px) rotateX(45deg)');
	});

	it('calls `onAnimationComplete` only for animations that finish, not ones it interrupts', async () => {
		const onAnimationComplete = vi.fn();
		const { rerender } = render(MotionBox, { x: 0, onAnimationComplete });
		await wait(300);
		const settled = onAnimationComplete.mock.calls.length;
		await rerender({ x: 40, onAnimationComplete });
		await wait(20);
		await rerender({ x: 80, onAnimationComplete });
		await wait(300);
		expect(onAnimationComplete.mock.calls.length - settled).toBe(1);
	});

	it('reports live values to `onUpdate` while it runs, ending on the target', async () => {
		const onUpdate = vi.fn<(latest: Record<string, number>) => void>();
		const { rerender } = render(MotionBox, { x: 0, onUpdate });
		await wait(300);
		onUpdate.mockClear();
		await rerender({ x: 40, onUpdate });
		await wait(300);
		const xs = onUpdate.mock.calls.map(([latest]) => latest.x);
		// Frames in between, not only the end.
		expect(xs.some((x) => x > 0 && x < 40)).toBe(true);
		expect(onUpdate.mock.lastCall?.[0]).toEqual({ opacity: 1, x: 40 });
		// Nothing after it settles.
		const settled = onUpdate.mock.calls.length;
		await wait(100);
		expect(onUpdate.mock.calls.length).toBe(settled);
	});

	it('reports every key the element has animated, not only the running ones', async () => {
		const onUpdate = vi.fn<(latest: Record<string, number>) => void>();
		const { rerender } = render(MotionKeys, { onUpdate });
		await wait(300);
		onUpdate.mockClear();
		// The fade moves opacity only; x still reports where the box stands.
		await rerender({ fade: true, onUpdate });
		await wait(300);
		expect(onUpdate.mock.lastCall?.[0]).toEqual({ opacity: 0.5, x: 40 });
	});

	// Ours: motion/react animates only the values whose target changed.
	it('keeps one key running while another re-targets around it', async () => {
		const transition = { opacity: { duration: 0.3 }, x: { duration: 0 } };
		const { rerender } = render(MotionBox, { x: 0, transition });
		// x moves every 30ms for 240ms, as a position that follows a layout shift does. A
		// restart of the fade on each would still be running 300ms after the last one.
		for (let x = 10; x <= 80; x += 10) {
			await wait(30);
			await rerender({ x, transition });
		}
		await wait(140);
		const box = screen.getByTestId('box');
		expect(getComputedStyle(box).opacity).toBe('1');
		expect(box.style.transform).toBe('translateX(80px)');
	});

	it('completes only the latest target, not an earlier one left running', async () => {
		const transition = { x: { duration: 0.1 }, opacity: { duration: 0.3 } };
		const { rerender } = render(MotionBox, { x: 0, transition });
		await wait(400);
		const onAnimationComplete = vi.fn();
		await rerender({ x: 40, transition, onAnimationComplete });
		await wait(30);
		// Only opacity changes, so x carries on and lands about 70ms later, mid-fade. Its
		// target is superseded, so its landing must not report the fade as done.
		await rerender({ x: 40, opacity: 0, transition, onAnimationComplete });
		await wait(150);
		expect(onAnimationComplete).not.toHaveBeenCalled();
		await wait(300);
		expect(onAnimationComplete).toHaveBeenCalledTimes(1);
	});

	it('keeps a running animation when only `onAnimationComplete` changes', async () => {
		const { rerender } = render(MotionBox, { x: 0 });
		await wait(300);
		const callbacks = [vi.fn()];
		await rerender({ x: 40, onAnimationComplete: callbacks[0] });
		// A new callback every 30ms, well inside the 80ms spring: a restart on each would keep
		// the spring from ever finishing while they arrive.
		for (let i = 0; i < 10; i += 1) {
			await wait(30);
			const next = vi.fn();
			callbacks.push(next);
			await rerender({ x: 40, onAnimationComplete: next });
		}
		expect(callbacks.reduce((sum, callback) => sum + callback.mock.calls.length, 0)).toBe(1);
		expect(screen.getByTestId('box').style.transform).toBe('translateX(40px)');
	});

	it('keeps the element mounted through `exit`, then removes it', async () => {
		const { rerender } = render(MotionBox, { show: true });
		await wait(300);
		await rerender({ show: false });
		flushSync();
		expect(screen.getByTestId('box')).toBeInTheDocument();
		await wait(200);
		expect(screen.queryByTestId('box')).toBeNull();
	});

	it('calls `onExitComplete` once the exit has finished', async () => {
		const onExitComplete = vi.fn();
		const { rerender } = render(MotionExit, { show: true, onExitComplete });
		await wait(300);
		await rerender({ show: false });
		await wait(200);
		expect(onExitComplete).toHaveBeenCalledTimes(1);
	});

	it('leaves an exiting element live, as AnimatePresence does (Svelte makes it inert)', async () => {
		const { rerender } = render(MotionExit, { show: true });
		await wait(300);
		await rerender({ show: false });
		const box = screen.getByTestId('box');
		expect(box.inert).toBe(false);
		expect(
			document.elementFromPoint(
				box.getBoundingClientRect().x + 2,
				box.getBoundingClientRect().y + 2,
			),
		).toBe(box);
	});

	it('drops the exit when the element is shown again before it finishes', async () => {
		const onExitComplete = vi.fn();
		const { rerender } = render(MotionExit, { show: true, onExitComplete });
		await wait(300);
		await rerender({ show: false });
		await wait(20);
		await rerender({ show: true });
		await wait(200);
		expect(getComputedStyle(screen.getByTestId('box')).opacity).toBe('1');
		expect(onExitComplete).not.toHaveBeenCalled();
	});

	it('puts a `pop` element back in flow when it is shown again before the exit finishes', async () => {
		const { rerender } = render(MotionExit, { show: true, pop: true });
		await wait(300);
		await rerender({ show: false });
		expect(screen.getByTestId('box').style.position).toBe('absolute');
		await wait(20);
		await rerender({ show: true });
		await wait(200);
		expect(screen.getByTestId('box').style.position).toBe('');
	});

	it('keeps style changes made while the element was leaving when it is shown again', async () => {
		const { rerender } = render(MotionExit, { show: true, color: 'blue' });
		await wait(300);
		await rerender({ show: false });
		await wait(20);
		await rerender({ show: true, color: 'red' });
		await wait(200);
		expect(screen.getByTestId('box').style.color).toBe('red');
		expect(getComputedStyle(screen.getByTestId('box')).opacity).toBe('1');
	});

	it('reorders a dragged item past its neighbours and springs it back into its slot', async () => {
		const orders: string[][] = [];
		render(MotionReorder, { onReorder: (next: string[]) => orders.push(next) });
		const c = screen.getByTestId('c');
		await wait(20); // the pointerdown listener attaches in a microtask
		const top = c.getBoundingClientRect().top + 15;
		const init = { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10 };
		c.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientY: top }));
		for (let i = 1; i <= 16; i++) {
			window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientY: top - i * 5 }));
			await wait(16);
		}
		expect(orders.at(-1)).toEqual(['c', 'a', 'b']);
		// The dragged item stays under the pointer: 80px up from where it started.
		expect(Math.round(c.getBoundingClientRect().top + 15)).toBe(Math.round(top - 80));
		expect(c.style.zIndex).toBe('1');
		window.dispatchEvent(new PointerEvent('pointerup', { ...init, clientY: top - 80 }));
		await wait(800);
		expect(c.getBoundingClientRect().top).toBe(
			screen.getByTestId('a').getBoundingClientRect().top - 30,
		);
		expect(c.style.zIndex).toBe('');
	});

	it('morphs an entering layoutId element out of the leaving one, which follows it', async () => {
		const { rerender, container } = render(MotionLayoutId, { sent: false });
		const card = screen.getByTestId('card');
		const from = card.getBoundingClientRect();
		await rerender({ sent: true });
		await Promise.resolve();
		const bubble = screen.getByTestId('bubble');
		const start = bubble.getBoundingClientRect();
		// The bubble starts in the card's box, near-transparent, and the card sits under it.
		expect(start.left).toBeCloseTo(from.left, 0);
		expect(start.top).toBeCloseTo(from.top, 0);
		expect(start.width).toBeCloseTo(from.width, 0);
		expect(Number(bubble.style.opacity)).toBeLessThan(0.5);
		// Its text keeps its own size while the box is stretched.
		expect(screen.getByTestId('text').getBoundingClientRect().width).toBeCloseTo(60, 0);
		await new Promise(requestAnimationFrame);
		await new Promise(requestAnimationFrame);
		const mid = bubble.getBoundingClientRect();
		const follower = card.getBoundingClientRect();
		expect(follower.left).toBeCloseTo(mid.left, 0);
		expect(follower.width).toBeCloseTo(mid.width, 0);
		await wait(600);
		expect(container.contains(card)).toBe(false);
		const end = bubble.getBoundingClientRect();
		expect([end.left, end.top, end.width, end.height]).toEqual([
			from.left + 250,
			from.top - 180,
			100,
			30,
		]);
		expect(bubble.style.transform).toBe('');
		expect(bubble.style.opacity).toBe('');
		expect(screen.getByTestId('text').style.transform).toBe('');
	});

	it('animates by hand from what `set` wrote to what `start` asks for', async () => {
		let controls: ReturnType<typeof animationControls> | undefined;
		render(MotionControls, { onReady: (ready: typeof controls) => (controls = ready) });
		const box = screen.getByTestId('box');
		controls!.set({ y: -7 });
		expect(box.style.transform).toBe('translateY(-7px)');
		const done = controls!.start({ y: 0, transition: { duration: 0.1 } });
		await wait(30);
		const y = new DOMMatrixReadOnly(getComputedStyle(box).transform).m42;
		expect(y).toBeLessThan(0);
		expect(y).toBeGreaterThan(-7);
		await done;
		expect(new DOMMatrixReadOnly(getComputedStyle(box).transform).m42).toBe(0);
	});

	it("writes `initial` numbers with motion's units before the animation starts", () => {
		render(MotionInitial);
		const box = screen.getByTestId('box');
		expect(box.style.borderRadius).toBe('8px');
		expect(box.style.zIndex).toBe('2');
	});

	it('shows the last keyframe of `animate` when `initial` is false', () => {
		render(MotionNoInitial);
		const box = screen.getByTestId('box');
		expect(box.style.opacity).toBe('1');
		expect(box.style.transform).toBe('translateX(24px)');
	});

	it("writes Motion's origin keys as one transform-origin when `initial` is false", () => {
		render(MotionNoInitial, { animate: { originX: 0, originY: 1, scale: 0.5 } });
		const box = screen.getByTestId('box');
		expect(box.style.transformOrigin).toBe('0% 100% 0px');
		expect(box.style.transform).toBe('scale(0.5)');
	});

	it('writes every Motion transform and value type when `initial` is false', () => {
		render(MotionNoInitial, {
			animate: { rotateX: 90, skewX: 10, z: 5, aspectRatio: 1, columnCount: 2, width: 40 },
		});
		const box = screen.getByTestId('box');
		expect(box.style.transform).toBe('translateZ(5px) rotateX(90deg) skewX(10deg)');
		expect(box.style.aspectRatio).toBe('1 / 1');
		expect(box.style.columnCount).toBe('2');
		expect(box.style.width).toBe('40px');
	});

	it("keeps the animated values when the caller's `style` changes after the first frame", async () => {
		const { rerender } = render(MotionStyleProp, { style: 'color: red' });
		const box = screen.getByTestId('box');
		await wait(50);
		expect(box.style.opacity).toBe('1');
		expect(box.style.color).toBe('red');
		await rerender({ style: 'background-color: blue' });
		flushSync();
		expect(box.style.opacity).toBe('1');
		expect(box.style.color).toBe('');
		expect(box.style.backgroundColor).toBe('blue');
	});

	it('does not slide a layoutPosition element for a move made in the update that mounts it', async () => {
		const { component } = render(MotionLayoutMount);
		component.show();
		flushSync();
		await wait(50);
		const tile = screen.getByTestId('tile');
		expect(getComputedStyle(tile).transform).toBe('none');
	});
});
