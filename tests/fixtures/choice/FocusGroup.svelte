<!-- Fixture for tests/group-focus-ring.test.ts: upstream's checkboxGroup and radioGroup. -->
<script lang="ts">
	import { CheckboxGroup, CheckboxItem } from '#lib/components/ui/checkbox-group/index.js';
	import { RadioGroup, RadioItem } from '#lib/components/ui/radio-group/index.js';

	let { role }: { role: 'checkbox' | 'radio' } = $props();
	const labels = ['Apples', 'Bananas', 'Cherries'];
</script>

{#if role === 'checkbox'}
	<CheckboxGroup checkedIndices={new Set()}>
		{#each labels as label, index (label)}
			<CheckboxItem {label} {index} checked={false} onToggle={() => {}} />
		{/each}
	</CheckboxGroup>
{:else}
	<RadioGroup selectedIndex={0}>
		{#each labels as label, index (label)}
			<RadioItem {label} {index} />
		{/each}
	</RadioGroup>
{/if}
