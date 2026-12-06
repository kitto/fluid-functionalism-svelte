<!-- Fixture for tests/motion.test.ts: a bottom-anchored region that gets its height in the same
     update that mounts a layoutPosition child, as InputMessage's attachment tray does. -->
<script lang="ts">
	import { layoutPosition } from '#lib/motion/index.js';
	import type { Attachment } from 'svelte/attachments';

	let shown = $state(false);
	export function show() {
		shown = true;
	}
	const grow: Attachment<HTMLElement> = (node) => {
		node.style.height = '40px';
	};
</script>

<div style="display: flex; flex-direction: column; justify-content: flex-end; height: 200px">
	{#if shown}
		<div style="height: 0px; overflow: hidden" {@attach grow}>
			<div data-testid="tile" style="height: 40px" {@attach layoutPosition()}></div>
		</div>
	{/if}
</div>
