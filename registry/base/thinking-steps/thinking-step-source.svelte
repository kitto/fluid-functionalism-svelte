<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 033f95e7 (ThinkingStepSource) -->
<script lang="ts">
	import { spring } from '#lib/springs.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import type { ThinkingStepSourceProps } from './thinking-steps.js';

	let { color = 'gray', delay = 0, children, class: className }: ThinkingStepSourceProps = $props();
	const sourceMotion = (): MotionProps => ({
		initial: { opacity: 0, scale: 0.85, filter: 'blur(4px)' },
		animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
		transition: {
			...spring.moderate,
			delay,
			filter: { duration: 0.12, delay },
		},
	});
</script>

<span style={motionStyle(sourceMotion)} {@attach motion(sourceMotion)}>
	<Badge variant="solid" size="sm" {color} class={className}>
		{@render children()}
	</Badge>
</span>
