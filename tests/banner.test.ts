// Ported from mickadesign/fluid-functionalism tests/banner.test.tsx @ d26eb157
/**
 * Banner's appear and dismiss are hand-rolled on framer's presence API (the
 * row and the banner move separately). These pin the behaviours that are easy
 * to break: a dismiss finishes even when the parent keeps re-rendering, focus
 * leaves a closing banner for a neighbour, the flex gap is taken back from the
 * first open, and a leaving banner takes no clicks.
 */
// Svelte: the components live in fixtures (tests/fixtures/banner), and Testing Library's
// `fireEvent` is awaited, which flushes Svelte's update the way React's act() does.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { bannerMotion } from '#lib/components/ui/banner/index.js';
import TickingBanner from './fixtures/banner/TickingBanner.svelte';
import FocusBanner from './fixtures/banner/FocusBanner.svelte';
import PlainBanner from './fixtures/banner/PlainBanner.svelte';
import GapToggle from './fixtures/banner/GapToggle.svelte';
import FlipBanner from './fixtures/banner/FlipBanner.svelte';

const closeMs = Number(bannerMotion.dismiss.row.duration) * 1000;

// Without vitest globals, Testing Library does not clean up between tests.
afterEach(cleanup);

describe('Banner dismiss', () => {
	it('finishes even when the parent re-renders mid-dismiss', async () => {
		const { queryByText, getByLabelText } = render(TickingBanner, { tickMs: 30 });
		await fireEvent.click(getByLabelText('Dismiss'));
		// Re-renders every 30ms used to restart the 240ms close each time, so it
		// never finished.
		await waitFor(() => expect(queryByText('Saved')).toBeNull(), {
			timeout: closeMs * 4,
		});
	});

	it('moves keyboard focus to the next focusable element', async () => {
		const { getByLabelText, getByText } = render(FocusBanner);
		const dismiss = getByLabelText('Dismiss');
		dismiss.focus();
		await fireEvent.click(dismiss);
		expect(document.activeElement).toBe(getByText('After'));
	});

	it('falls back to the previous focusable element when nothing follows', async () => {
		const { getByLabelText, getByText } = render(FocusBanner, { after: false });
		const dismiss = getByLabelText('Dismiss');
		dismiss.focus();
		await fireEvent.click(dismiss);
		expect(document.activeElement).toBe(getByText('Before'));
	});

	it('takes no clicks once it starts leaving', async () => {
		const { getByLabelText, getByText } = render(PlainBanner);
		await fireEvent.click(getByLabelText('Dismiss'));
		const content = getByText('Saved').closest('[data-slot="banner"]')!
			.parentElement as HTMLElement;
		await waitFor(() => expect(content.style.pointerEvents).toBe('none'), {
			timeout: closeMs * 2,
		});
	});
});

describe('Banner gap', () => {
	const rowGap = '12px';

	const row = (root: HTMLElement) =>
		root.querySelector('[data-slot="banner"]')!.parentElement!.parentElement!
			.parentElement as HTMLElement;

	it('takes the gap back from the very first open', async () => {
		const { getByText, getByTestId } = render(GapToggle, { initial: false });
		await fireEvent.click(getByText('Open'));
		// framer applies the measured gap on the next animation frame, which in
		// a browser runs before the first paint.
		await new Promise<void>((r) => requestAnimationFrame(() => r()));
		// Starting closed used to open with gap 0, so the content below jumped
		// by the whole gap on the first frame. The row has barely opened, so the
		// margin is still close to minus the whole gap. How far the spring got
		// depends on how long that frame took, and a busy CI runner reached 18%
		// (-9.8px), so the bar is half the gap: 0 still fails it.
		expect(parseFloat(row(getByTestId('column')).style.marginBottom)).toBeLessThan(
			-parseFloat(rowGap) / 2,
		);
	});

	it('takes the gap back on the first frame even when the open is held', async () => {
		const { getByText, getByTestId } = render(GapToggle, { initial: false });
		await fireEvent.click(getByText('Open'));
		// Motion holds an animation's start while the main thread is busy, so
		// the row may not have moved by the first frame. The margin has to come
		// from the measured gap alone; it used to read 0 here, because the gap
		// was set before the margin's transform subscribed to it.
		const until = performance.now() + 150;
		while (performance.now() < until) {
			// a long task between the open and the first frame
		}
		await new Promise<void>((r) => requestAnimationFrame(() => r()));
		const el = row(getByTestId('column'));
		const open = parseFloat(el.style.gridTemplateRows);
		// How far the row got depends on the runner: a busy CI runner reached
		// 95% by this frame. While it is still opening, a margin of 0 can't match
		// the gap it should be taking back.
		expect(open).toBeLessThan(1);
		expect(parseFloat(el.style.marginBottom)).toBeCloseTo((open - 1) * parseFloat(rowGap), 5);
	});

	it('takes nothing back when the banner is the only child', async () => {
		const { getByText, getByTestId } = render(GapToggle, { initial: false, alone: true });
		await fireEvent.click(getByText('Open'));
		await waitFor(() => {
			const margin = row(getByTestId('column')).style.marginBottom;
			expect(margin === '' || parseFloat(margin) === 0).toBe(true);
		});
	});
});

describe('Banner re-open', () => {
	it('keeps its scale continuous when re-opened mid-dismiss', async () => {
		const { getByText } = render(FlipBanner);
		const content = () =>
			getByText('Saved').closest('[data-slot="banner"]')!.parentElement as HTMLElement;
		const scaleOf = (el: HTMLElement) => {
			const match = el.style.transform.match(/scale\(([\d.]+)\)/);
			return match ? Number(match[1]) : 1;
		};

		await fireEvent.click(getByText('Flip'));
		// Let the dismiss run about half way.
		await new Promise((r) => setTimeout(r, closeMs / 2));
		const before = scaleOf(content());
		await fireEvent.click(getByText('Flip'));
		await new Promise((r) => setTimeout(r, 34));
		const after = scaleOf(content());
		// The appear formula used to take over at once and snap the scale by
		// ~10%; now it continues from where the dismiss left it.
		expect(Math.abs(after - before)).toBeLessThan(0.05);
	});
});
