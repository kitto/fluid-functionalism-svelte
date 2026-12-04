<!-- Fixture for tests/motion.test.ts: an element that moves, then only fades. -->
<script lang="ts">
	import { motion } from '#lib/motion/index.js';

	let {
		fade = false,
		onUpdate,
	}: { fade?: boolean; onUpdate?: (latest: Record<string, number>) => void } = $props();
</script>

<div
	data-testid="box"
	{@attach motion(() => ({
		initial: { opacity: 0, x: 0 },
		animate: fade ? { opacity: 0.5 } : { opacity: 1, x: 40 },
		transition: { type: 'spring', duration: 0.08, bounce: 0 },
		onUpdate,
	}))}
>
	box
</div>
