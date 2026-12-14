<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (TagsEditor) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import {
		Combobox,
		ComboboxChips,
		ComboboxContent,
		ComboboxEmpty,
		ComboboxItem,
		ComboboxList,
	} from '#lib/components/ui/combobox/index.js';
	import { BARE_FIELD, CELL_CONTROL, itemText, tagsFit } from './data-table.svelte.js';

	let {
		boundary,
		wrap,
		reach,
		boxRef = $bindable(null),
		onFocus,
		onBlur,
		value,
		options,
		creatable,
		placeholder,
		label,
		onChange,
	}: {
		boundary: Element | null;
		/** The column wraps its text: the chips wrap onto more lines too. */
		wrap: boolean;
		reach: string;
		boxRef?: HTMLDivElement | null;
		onFocus: () => void;
		onBlur: () => void;
		value: string[];
		options: readonly string[];
		creatable: boolean;
		placeholder?: string;
		label: string;
		onChange: (value: string[]) => void;
	} = $props();

	// Tags made here join the list for this table's life.
	let made = $state.raw<string[]>([]);
	const items = $derived([...new Set([...options, ...made, ...value])]);
</script>

<div
	bind:this={boxRef}
	onfocusin={onFocus}
	onfocusout={onBlur}
	class={cn(CELL_CONTROL, reach, tagsFit(wrap))}
>
	<Combobox
		multiple
		{items}
		{value}
		onValueChange={(v) => onChange(Array.isArray(v) ? v : v ? [v] : [])}
		onCreate={creatable
			? (query) => {
					made = [...made, query];
					return query;
				}
			: undefined}
	>
		<ComboboxChips
			variant="borderless"
			aria-label={label}
			placeholder={placeholder ?? ''}
			class={cn('w-full min-w-0', BARE_FIELD)}
		/>
		<ComboboxContent collisionBoundary={boundary} collisionPadding={4}>
			<ComboboxEmpty>No tags match</ComboboxEmpty>
			<ComboboxList>
				{#snippet children(item)}
					<ComboboxItem value={itemText(item)}>{itemText(item)}</ComboboxItem>
				{/snippet}
			</ComboboxList>
		</ComboboxContent>
	</Combobox>
</div>
