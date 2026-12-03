<!-- Fixture for tests/tabs-reorder.test.ts: keyed tabs whose order the test swaps. -->
<script lang="ts">
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';

	let { labels }: { labels: string[] } = $props();
</script>

<Tabs selectedIndex={3} onSelect={() => {}}>
	{#each labels as label, index (label)}
		<TabsItem {index} {label} />
	{/each}
</Tabs>
