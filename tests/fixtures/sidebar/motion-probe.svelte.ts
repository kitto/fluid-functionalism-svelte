// Stand-in for the motion adapter in tests/sidebar-hover.test.ts, as upstream's mock of motion.div:
// it stamps the animation's start and destination on the element instead of running a spring.
import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type { MotionProps } from '#lib/motion/index.js';

export function probeMotion(props: () => MotionProps): Attachment<HTMLElement | SVGElement> {
	return (node) => {
		const el = node as HTMLElement;
		let first = true;
		$effect(() => {
			const { initial, animate, transition, onAnimationComplete } = props();
			untrack(() => {
				if (first) el.dataset.start = JSON.stringify(initial);
				first = false;
				el.dataset.target = JSON.stringify(animate);
				el.dataset.transition = JSON.stringify(transition);
				// Upstream's AnimatePresence mock drops a leaving node at once.
				if (onAnimationComplete) queueMicrotask(onAnimationComplete);
			});
		});
	};
}
