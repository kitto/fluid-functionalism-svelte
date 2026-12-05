<!-- Fixture for tests/combobox.test.ts: a single Combobox whose value is bound. -->
<script lang="ts">
	import {
		Combobox,
		ComboboxInput,
		ComboboxContent,
		ComboboxList,
		ComboboxItem,
	} from '#lib/components/ui/combobox/index.js';

	let { initial }: { initial?: string } = $props();
	// svelte-ignore state_referenced_locally
	let value = $state(initial);
	const items = [
		{ value: 'next', label: 'Next.js' },
		{ value: 'astro', label: 'Astro' },
	];
</script>

<Combobox {items} bind:value>
	<ComboboxInput placeholder="Pick" />
	<ComboboxContent>
		<ComboboxList>
			{#snippet children(item)}
				{#if typeof item !== 'string'}
					<ComboboxItem value={item.value}>{item.label}</ComboboxItem>
				{/if}
			{/snippet}
		</ComboboxList>
	</ComboboxContent>
</Combobox>
<output data-testid="bound">{value ?? 'unset'}</output>
