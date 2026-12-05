<!-- Fixture for tests/combobox-unknown-values.test.ts: upstream's `Harness`. -->
<script lang="ts">
	import {
		Combobox,
		ComboboxInput,
		ComboboxContent,
		ComboboxEmpty,
		ComboboxList,
		ComboboxItem,
	} from '#lib/components/ui/combobox/index.js';

	let { initial, calls }: { initial: string[]; calls: string[][] } = $props();

	const items = [
		{ value: 'a', label: 'Alpha' },
		{ value: 'b', label: 'Beta' },
	];
	// svelte-ignore state_referenced_locally
	let value = $state<string[]>(initial);
</script>

<Combobox
	multiple
	{items}
	{value}
	onValueChange={(next: string[]) => {
		calls.push(next);
		value = next;
	}}
>
	<ComboboxInput placeholder="Pick" />
	<ComboboxContent>
		<ComboboxEmpty>None.</ComboboxEmpty>
		<ComboboxList>
			{#snippet children(item)}
				{#if typeof item !== 'string'}
					<ComboboxItem value={item.value}>{item.label}</ComboboxItem>
				{/if}
			{/snippet}
		</ComboboxList>
	</ComboboxContent>
</Combobox>
