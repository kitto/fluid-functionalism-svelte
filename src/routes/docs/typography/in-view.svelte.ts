// Svelte-only: motion/react's useInView({ amount }) and useReducedMotion, as getters.
// The attachment watches the element; `inView()` reads whether half of it shows.

export function useInView(amount = 0.5) {
	let inView = $state(false);
	return {
		attach: (node: Element) => {
			const io = new IntersectionObserver(
				([entry]) => {
					inView = entry.isIntersecting;
				},
				{ threshold: amount },
			);
			io.observe(node);
			return () => io.disconnect();
		},
		get inView() {
			return inView;
		},
	};
}
