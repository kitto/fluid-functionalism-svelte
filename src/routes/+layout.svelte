<script lang="ts">
	import '../app.css';
	import { MotionConfig } from '#lib/motion/index.js';
	import { ShapeProvider } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import SidebarLayout from '#lib/site/sidebar-layout.svelte';

	let { children } = $props();
</script>

<!-- As upstream's app/layout.tsx: reducedMotion="user" makes every motion
     component honor the OS "reduce motion" setting: transform / scale /
     position / layout animations are dropped, opacity and color fades are
     kept. One switch for the whole system — see motion-guidelines.md. -->
<MotionConfig reducedMotion="user">
	<!-- Upstream's first visit is sharp (DEFAULT_SETTINGS in lib/docs/site-settings.ts). -->
	<ShapeProvider defaultShape="sharp">
		<SizeProvider>
			<SidebarLayout>
				{@render children()}
			</SidebarLayout>
		</SizeProvider>
	</ShapeProvider>
</MotionConfig>
