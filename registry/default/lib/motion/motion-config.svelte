<!-- Svelte-only, no upstream file: motion/react's `MotionConfig`, for the adapter in motion.svelte.ts. -->
<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import { pushMotionConfig, type ReducedMotionConfig } from './motion.svelte.js';

	let {
		children,
		reducedMotion = 'never',
	}: {
		children?: Snippet;
		/** As motion/react: `user` follows the OS setting, `always` and `never` force it. */
		reducedMotion?: ReducedMotionConfig;
	} = $props();

	// Registered during init, before any child's attachment runs.
	onDestroy(
		pushMotionConfig({
			get reducedMotion() {
				return reducedMotion;
			},
		}),
	);
</script>

{@render children?.()}
