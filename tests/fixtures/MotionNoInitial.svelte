<script lang="ts">
	import { motion, type MotionTarget } from '#lib/motion/index.js';

	let { animate = { opacity: [0, 1], x: [0, 24] } }: { animate?: MotionTarget } = $props();
</script>

<div
	data-testid="box"
	{@attach motion(() => ({
		initial: false,
		animate,
		transition: { duration: 10 },
	}))}
>
	box
</div>
