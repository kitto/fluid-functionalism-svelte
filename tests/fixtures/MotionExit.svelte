<script lang="ts">
	import { motion, presence } from '#lib/motion/index.js';

	let {
		show = true,
		onExitComplete,
		pop = false,
		color = 'blue',
	}: { show?: boolean; onExitComplete?: () => void; pop?: boolean; color?: string } = $props();
</script>

<!-- The motion props read no component props, so nothing re-runs the attachment when the branch
     comes back: only the transition can put the element back. -->
{#if show}
	<div
		data-testid="box"
		style:color
		{@attach motion(() => ({
			initial: { opacity: 0 },
			animate: { opacity: 1 },
			transition: { duration: 0.05 },
		}))}
		out:presence={{ exit: { opacity: 0, transition: { duration: 0.06 } }, onExitComplete, pop }}
	>
		box
	</div>
{/if}
