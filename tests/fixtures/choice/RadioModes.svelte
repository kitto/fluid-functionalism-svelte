<!-- Fixture for tests/radio-group.test.ts: a value-controlled group, or one with nothing
     selected through per-item `selected`. -->
<script lang="ts">
	import { RadioGroup, RadioItem } from '#lib/components/ui/radio-group/index.js';

	let {
		mode,
		initial,
		onValueChange,
	}: {
		mode: 'value' | 'items';
		initial?: string;
		onValueChange?: (value: string) => void;
	} = $props();
	const options = ['Small', 'Medium', 'Large'];
	// svelte-ignore state_referenced_locally
	let value = $state(initial);
	let picked = $state<number | null>(null);
</script>

{#if mode === 'value'}
	<RadioGroup
		value={value ?? ''}
		onValueChange={(v) => {
			value = v;
			onValueChange?.(v);
		}}
	>
		{#each options as label, index (label)}
			<RadioItem {label} {index} value={label.toLowerCase()} />
		{/each}
	</RadioGroup>
{:else}
	<RadioGroup>
		{#each options as label, index (label)}
			<RadioItem {label} {index} selected={picked === index} onSelect={() => (picked = index)} />
		{/each}
	</RadioGroup>
{/if}
<output data-testid="value">{value}</output>
