<!-- Fixture for tests/ui-polish.test.ts: upstream's Combobox in "floors the popup while
     nothing matches". -->
<script lang="ts">
	import {
		Combobox,
		ComboboxInput,
		ComboboxContent,
		ComboboxEmpty,
		ComboboxList,
		ComboboxItem,
	} from '#lib/components/ui/combobox/index.js';

	const items = [
		{ value: 'next', label: 'Next.js' },
		{ value: 'remix', label: 'Remix' },
	];
</script>

<Combobox {items}>
	<ComboboxInput placeholder="Pick" />
	<ComboboxContent>
		<ComboboxEmpty>No framework found.</ComboboxEmpty>
		<ComboboxList>
			{#snippet children(item)}
				{#if typeof item !== 'string'}
					<ComboboxItem value={item.value}>{item.label}</ComboboxItem>
				{/if}
			{/snippet}
		</ComboboxList>
	</ComboboxContent>
</Combobox>
