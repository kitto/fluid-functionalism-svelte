<script lang="ts">
	import '../app.css';
	import { MotionConfig } from '#lib/motion/index.js';

	let { children } = $props();
</script>

<!-- As upstream's app/layout.tsx: reducedMotion="user" makes every motion
     component honor the OS "reduce motion" setting: transform / scale /
     position / layout animations are dropped, opacity and color fades are
     kept. One switch for the whole system — see motion-guidelines.md. -->
<MotionConfig reducedMotion="user">
	{@render children()}
</MotionConfig>
