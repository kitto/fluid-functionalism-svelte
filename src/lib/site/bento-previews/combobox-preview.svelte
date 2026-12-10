<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (ComboboxPreview) -->
<script lang="ts">
	import {
		Combobox,
		ComboboxChips,
		ComboboxContent,
		ComboboxList,
		ComboboxItem,
		ComboboxEmpty,
		type ComboboxItemData,
	} from '#lib/components/ui/combobox/index.js';
	import {
		COMBOBOX_COMPONENTS,
		COMBOBOX_COPY,
		COMBOBOX_DEFAULT_VALUES,
	} from '#lib/docs/combobox-options.js';

	// Mirrors the Combobox playground's default (multiple, chips field,
	// bordered, no icon) with two chips already in.
	let values = $state<string[]>(COMBOBOX_DEFAULT_VALUES);
	const items: readonly ComboboxItemData[] = COMBOBOX_COMPONENTS;
</script>

<div class="w-full max-w-[280px]">
	<Combobox multiple {items} value={values} onValueChange={(v: string[]) => (values = v)}>
		<ComboboxChips placeholder={COMBOBOX_COPY.placeholderMultiple} class="w-full" />
		<ComboboxContent>
			<ComboboxEmpty>{COMBOBOX_COPY.empty}</ComboboxEmpty>
			<ComboboxList>
				{#snippet children(item)}
					{@const v = typeof item === 'string' ? item : item.value}
					{@const label = typeof item === 'string' ? item : item.label}
					<ComboboxItem value={v}>{label}</ComboboxItem>
				{/snippet}
			</ComboboxList>
		</ComboboxContent>
	</Combobox>
</div>
