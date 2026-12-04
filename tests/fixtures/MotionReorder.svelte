<!-- Fixture for tests/motion.test.ts: a Reorder group of three 30px rows. -->
<script lang="ts">
	import { reorderGroup } from '#lib/motion/index.js';

	let { onReorder }: { onReorder?: (values: string[]) => void } = $props();
	let items = $state(['a', 'b', 'c']);
	const reorder = reorderGroup(() => ({
		axis: 'y',
		values: items,
		onReorder: (next) => {
			items = next;
			onReorder?.(next);
		},
	}));
</script>

<ul {@attach reorder.attach} style="display: flex; flex-direction: column; margin: 0; padding: 0">
	{#each items as item (item)}
		<li
			data-testid={item}
			style="height: 30px; list-style: none"
			{@attach reorder.item(() => ({ value: item, transition: { duration: 0.08 } }))}
		>
			{item}
		</li>
	{/each}
</ul>
