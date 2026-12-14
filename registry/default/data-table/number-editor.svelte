<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (NumberEditor) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import {
		Combobox,
		ComboboxContent,
		ComboboxEmpty,
		ComboboxInput,
		ComboboxItem,
		ComboboxList,
	} from '#lib/components/ui/combobox/index.js';
	import { BARE_FIELD, CELL_CONTROL, itemText } from './data-table.svelte.js';

	let {
		boundary,
		reach,
		boxRef = $bindable(null),
		onFocus,
		onBlur,
		value,
		options = [],
		placeholder,
		label,
		onChange,
	}: {
		boundary: Element | null;
		reach: string;
		boxRef?: HTMLDivElement | null;
		onFocus: () => void;
		onBlur: () => void;
		value: number | null;
		options?: readonly number[];
		placeholder?: string;
		label: string;
		onChange: (value: number | null) => void;
	} = $props();

	// The list: the column's options, plus the cell's own value when it's
	// one of none of them, so the field can show it.
	const items = $derived(
		[...new Set([...options, ...(value === null ? [] : [value])])]
			.sort((a, b) => a - b)
			.map(String),
	);
</script>

<div
	bind:this={boxRef}
	onfocusin={onFocus}
	onfocusout={onBlur}
	class={cn(
		CELL_CONTROL,
		reach,
		// The text field takes the column's width rather than setting it.
		'[&_input]:w-0',
		// No chevron: the list opens as you type or press ↓.
		'[&_[aria-label=Open]]:hidden',
	)}
>
	<Combobox
		{items}
		value={value === null ? '' : String(value)}
		onValueChange={(v) => {
			const s = Array.isArray(v) ? v[0] : v;
			onChange(s === '' || s === undefined ? null : Number(s));
		}}
		onCreate={(query) => {
			// Any number typed is taken, not just the listed ones.
			const n = Number(query.replace(',', '.'));
			return Number.isFinite(n) ? String(n) : undefined;
		}}
		createLabel={(query) => `Use ${query}`}
		filter={(item, query) => {
			// The whole list while the field still shows its own value (on
			// opening); numbers that start with what's typed after that.
			const q = query.trim();
			return q === '' || (value !== null && q === String(value)) || itemText(item).startsWith(q);
		}}
	>
		<ComboboxInput
			variant="borderless"
			aria-label={label}
			inputmode="decimal"
			onfocus={(e) => e.currentTarget.select()}
			placeholder={placeholder ?? ''}
			class={cn('w-full min-w-0 tabular-nums', BARE_FIELD)}
		/>
		<ComboboxContent collisionBoundary={boundary} collisionPadding={4}>
			<ComboboxEmpty>Type a number</ComboboxEmpty>
			<ComboboxList>
				{#snippet children(item)}
					<ComboboxItem value={itemText(item)}>{itemText(item)}</ComboboxItem>
				{/snippet}
			</ComboboxList>
		</ComboboxContent>
	</Combobox>
</div>
