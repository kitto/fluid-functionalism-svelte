<!-- Fixture for tests/tabs-hover-pill.test.ts: four tabs, the second selected. -->
<script lang="ts">
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
</script>

<Tabs selectedIndex={1} onSelect={() => {}}>
	{#each ['One', 'Two', 'Three', 'Four'] as label, index (label)}
		<TabsItem {index} {label} />
	{/each}
</Tabs>
