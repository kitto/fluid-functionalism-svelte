<!-- Fixture for tests/motion.test.ts: an element animated by hand through animationControls. -->
<script lang="ts">
	import { animationControls } from '#lib/motion/index.js';

	let { onReady }: { onReady: (controls: ReturnType<typeof animationControls>) => void } = $props();
	const controls = animationControls();
	// svelte-ignore state_referenced_locally
	onReady(controls);
</script>

<div data-testid="box" style="width: 20px; height: 20px" {@attach controls.attach}></div>
