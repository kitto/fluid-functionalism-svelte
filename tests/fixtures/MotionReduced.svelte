<script lang="ts">
	import { MotionConfig, motion } from '#lib/motion/index.js';

	let { rotateX = 0, x = 0 }: { rotateX?: number; x?: number } = $props();
</script>

<MotionConfig reducedMotion="always">
	<div
		data-testid="box"
		{@attach motion(() => ({
			initial: false,
			animate: { rotateX, x, opacity: 1 },
			transition: { duration: 0.4 },
		}))}
	>
		box
	</div>
</MotionConfig>
