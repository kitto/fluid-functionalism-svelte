<!-- Fixture for tests/checkbox-group-base.test.ts: upstream's Settings, a checkbox group whose
     parent owns a set of checked rows. -->
<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { CheckboxGroup, CheckboxItem } from '#lib/components/ui/checkbox-group/index.js';

	const labels = ['Email', 'Push', 'SMS'];
	const checked = new SvelteSet<number>();
	const toggle = (index: number) => {
		if (checked.has(index)) checked.delete(index);
		else checked.add(index);
	};
</script>

<CheckboxGroup checkedIndices={checked}>
	{#each labels as label, index (label)}
		<CheckboxItem {label} {index} checked={checked.has(index)} onToggle={() => toggle(index)} />
	{/each}
</CheckboxGroup>
