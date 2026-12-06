<!-- Fixture for tests/motion.test.ts: a motion element whose caller passes a changing style. -->
<script lang="ts">
	import { inlineStyle, motion, motionStyle, type MotionProps } from '#lib/motion/index.js';

	let { style }: { style?: string } = $props();
	const fade = (): MotionProps => ({
		initial: { opacity: 0 },
		animate: { opacity: 1 },
		transition: { duration: 0 },
	});
	const fadeStyle = motionStyle(fade, () => style);
</script>

<div
	data-testid="box"
	style={fadeStyle}
	{@attach inlineStyle(() => style)}
	{@attach motion(fade)}
></div>
