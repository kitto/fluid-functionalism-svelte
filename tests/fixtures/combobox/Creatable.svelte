<!-- Fixture for tests/combobox.test.ts: a multiple Combobox with onCreate and hideSelected. -->
<script lang="ts">
	import {
		Combobox,
		ComboboxChips,
		ComboboxContent,
		ComboboxEmpty,
		ComboboxList,
		ComboboxItem,
	} from '#lib/components/ui/combobox/index.js';

	let { initial = [], hideSelected = false }: { initial?: string[]; hideSelected?: boolean } =
		$props();
	// svelte-ignore state_referenced_locally
	let value = $state<string[]>(initial);
	let items = $state.raw([
		{ value: 'a', label: 'Alpha' },
		{ value: 'b', label: 'Beta' },
	]);
</script>

<Combobox
	multiple
	{items}
	{hideSelected}
	bind:value
	onCreate={(query) => {
		const item = { value: query.toLowerCase(), label: query };
		items = [...items, item];
		return item;
	}}
>
	<ComboboxChips placeholder="Add…" />
	<ComboboxContent>
		<ComboboxEmpty allSelected="All added.">None.</ComboboxEmpty>
		<ComboboxList>
			{#snippet children(item)}
				{#if typeof item !== 'string'}
					<ComboboxItem value={item.value}>{item.label}</ComboboxItem>
				{/if}
			{/snippet}
		</ComboboxList>
	</ComboboxContent>
</Combobox>
<output data-testid="bound">{value.join(',')}</output>
