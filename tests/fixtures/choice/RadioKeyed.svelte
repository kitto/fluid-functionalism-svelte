<!-- Fixture for tests/radio-group.test.ts: a value-controlled group whose keyed rows can be
     inserted ahead of the ones already mounted. -->
<script lang="ts">
	import { RadioGroup, RadioItem } from '#lib/components/ui/radio-group/index.js';

	let { options, value }: { options: string[]; value: string } = $props();
</script>

<RadioGroup {value}>
	{#each options as label, index (label)}
		<RadioItem {label} {index} value={label.toLowerCase()} />
	{/each}
</RadioGroup>
