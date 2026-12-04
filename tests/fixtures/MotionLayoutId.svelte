<!-- Fixture for tests/motion.test.ts: a card that leaves as a bubble with its layoutId mounts
     elsewhere, as a queued message turns into a sent one. -->
<script lang="ts">
	import { layoutCorrect, layoutId, presence } from '#lib/motion/index.js';

	let { sent = false }: { sent?: boolean } = $props();
	const transition = { type: 'spring' as const, duration: 0.3, bounce: 0 };
</script>

<div style="position: relative; height: 300px; width: 400px">
	{#if !sent}
		<div
			data-testid="card"
			style="position: absolute; left: 0; top: 200px; width: 300px; height: 40px"
			{@attach layoutId(() => ({ id: 'm' }))}
			out:presence={{ exit: { opacity: 0, scale: 0.9, transition: { duration: 0.2 } } }}
		>
			card
		</div>
	{/if}
	{#if sent}
		<div
			data-testid="bubble"
			style="position: absolute; left: 250px; top: 20px; width: 100px; height: 30px"
			{@attach layoutId(() => ({ id: 'm', transition }))}
		>
			<span
				data-testid="text"
				style="display: inline-block; width: 60px; height: 20px"
				{@attach layoutCorrect}>sent</span
			>
		</div>
	{/if}
</div>
