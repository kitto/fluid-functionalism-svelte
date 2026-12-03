// Ours: `<motion.div layout>` for the docs demos where a ball moves because its track's
// `justify-*` class changes. The library's `layoutPosition` watches the parent's children and
// size, which a class change touches neither of, so this watches the parent's class instead and
// slides the element from where it was with the same spring.
import { animate, type AnimationOptions } from 'motion';
import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { prefersReducedMotion } from 'svelte/motion';

/** The translate part of the element's transform, from its computed matrix. */
function currentTranslate(node: Element) {
	const transform = getComputedStyle(node).transform;
	if (!transform || transform === 'none') return { x: 0, y: 0 };
	const matrix = new DOMMatrixReadOnly(transform);
	return { x: matrix.m41, y: matrix.m42 };
}

/** The element's left and top without its transform: its layout position. */
function measure(node: Element) {
	const rect = node.getBoundingClientRect();
	const translate = currentTranslate(node);
	return { x: rect.left - translate.x, y: rect.top - translate.y };
}

export function layoutSlide(
	props: () => { transition?: AnimationOptions },
): Attachment<HTMLElement> {
	return (node) => {
		const parent = node.parentElement;
		if (!parent) return;
		let controls: ReturnType<typeof animate> | undefined;
		let last = measure(node);

		const check = () => {
			const next = measure(node);
			const from = currentTranslate(node);
			const dx = last.x - next.x + from.x;
			const dy = last.y - next.y + from.y;
			last = next;
			if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
			controls?.stop();
			// Reduced motion: the element is already at its new place.
			if (prefersReducedMotion.current) {
				node.style.transform = '';
				return;
			}
			node.style.transform = `translate(${dx}px, ${dy}px)`;
			const { transition } = untrack(props);
			controls = animate(node, { x: [dx, 0], y: [dy, 0] }, transition);
		};

		const observer = new MutationObserver(check);
		observer.observe(parent, { attributes: true, attributeFilter: ['class'] });
		const rebase = () => (last = measure(node));
		addEventListener('scroll', rebase, { capture: true, passive: true });
		addEventListener('resize', rebase);
		return () => {
			observer.disconnect();
			removeEventListener('scroll', rebase, { capture: true });
			removeEventListener('resize', rebase);
			controls?.stop();
		};
	};
}
