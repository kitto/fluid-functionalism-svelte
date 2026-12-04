// Ours: FluidHoverHighlight's `onFrame` reports each fill's own box. Upstream gets this from
// each motion.div's onUpdate closing over its own render; here a leaving fill must keep
// reporting against its own last rect after a new one has entered.
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import type { MotionProps } from '#lib/motion/index.js';
import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';

// Springs don't run here: the attachment animates nothing and keeps each element's latest
// props, so the test can call its onUpdate the way a running animation would.
const latest = new Map<Element, MotionProps>();
vi.mock('#lib/motion/index.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('#lib/motion/index.js')>();
	return {
		...actual,
		motion: (props: () => MotionProps) => (node: Element) => {
			latest.set(node, props());
		},
	};
});

const rect = (top: number) => ({ left: 0, top, width: 200, height: 36 });

describe('FluidHoverHighlight onFrame', () => {
	it("reports a leaving fill against its own last rect, not the new fill's", async () => {
		const frames: { y: number; height: number; opacity: number }[] = [];
		const onFrame = (box: { y: number; height: number; opacity: number }) => frames.push(box);
		const { container, rerender } = render(FluidHoverHighlight, {
			rect: rect(72),
			session: 1,
			onFrame,
		});
		flushSync();
		await rerender({ rect: rect(180), session: 2, onFrame });
		flushSync();
		const fills = [...container.querySelectorAll('[data-slot=fluid-hover-highlight]')];
		expect(fills).toHaveLength(2);
		const [leaving, entering] = fills.map((el) => latest.get(el)!);
		// Only opacity moves on the way out, so the box falls back to the rect.
		leaving.onUpdate!({ opacity: 0.4 });
		entering.onUpdate!({ opacity: 0.6 });
		expect(frames).toEqual([
			{ y: 72, height: 36, opacity: 0.4 },
			{ y: 180, height: 36, opacity: 0.6 },
		]);
	});
});
