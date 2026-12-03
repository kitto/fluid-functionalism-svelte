<script lang="ts">
	import { MotionConfig, motion } from '#lib/motion/index.js';

	let { rotateX = 0 }: { rotateX?: number } = $props();
</script>

<MotionConfig reducedMotion="always">
	<div
		data-testid="box"
		{@attach motion(() => ({
			initial: false,
			animate: { rotateX, opacity: 1 },
			transition: { duration: 0.4 },
		}))}
	>
		box
	</div>
</MotionConfig>
