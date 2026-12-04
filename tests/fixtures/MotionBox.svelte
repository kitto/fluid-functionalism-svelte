<script lang="ts">
	import { motion, presence } from '#lib/motion/index.js';

	let {
		show = true,
		x = 0,
		opacity = 1,
		onAnimationComplete,
		onUpdate,
		transition = { type: 'spring', duration: 0.08, bounce: 0 },
	}: {
		show?: boolean;
		x?: number;
		opacity?: number;
		onAnimationComplete?: () => void;
		onUpdate?: (latest: Record<string, number>) => void;
		transition?: Record<string, unknown>;
	} = $props();
</script>

{#if show}
	<div
		data-testid="box"
		{@attach motion(() => ({
			initial: { opacity: 0, x: 0 },
			animate: { opacity, x },
			transition,
			onAnimationComplete,
			onUpdate,
		}))}
		out:presence={{ exit: { opacity: 0, transition: { duration: 0.06 } } }}
	>
		box
	</div>
{/if}
