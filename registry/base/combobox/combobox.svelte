<!-- Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ d26eb157 (Combobox) -->
<script
	lang="ts"
	generics="T extends ComboboxItemData = ComboboxItemData, Multiple extends boolean = false"
>
	import { Combobox as ComboboxPrimitive } from '@mattpilott/base-ui-svelte/combobox';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { PopupShield } from '#lib/popup/index.js';
	import {
		ALWAYS_HIGHLIGHT,
		CREATE_VALUE,
		defaultCreateLabel,
		isCreateItem,
		itemLabel,
		itemValue,
		setComboboxContext,
		toValues,
		type ComboboxActions,
		type ComboboxItemData,
		type ComboboxProps,
		type ComboboxValue,
		type Highlight,
	} from './combobox.js';

	let {
		children,
		items,
		multiple,
		// Svelte: `value` is bindable (DIVERGENCES.md, combobox-base).
		value = $bindable(),
		defaultValue,
		onValueChange,
		filter,
		onCreate,
		createLabel = defaultCreateLabel,
		hideSelected = false,
		disabled = false,
		name,
		required,
		size,
	}: ComboboxProps<T, Multiple> = $props();

	const isMultiple = $derived(!!multiple);
	// svelte-ignore state_referenced_locally
	let internalValues = $state<string[]>(toValues(defaultValue));
	let inputValue = $state('');
	let open = $state(false);
	let highlight = $state<Highlight | null>(null);
	const actionsRef: { current: ComboboxActions | null } = { current: null };
	// Svelte: the field sets it as it mounts; reactive, so the shield and the
	// positioner follow it.
	let anchorEl = $state<HTMLDivElement | null>(null);
	const anchorRef = {
		get current() {
			return anchorEl;
		},
		set current(node: HTMLDivElement | null) {
			anchorEl = node;
		},
	};
	// Memoized on the prop identity: a string value is stable by nature and a
	// consumer's array is state, so the derived array (and everything keyed on
	// it) only changes when the selection does.
	const controlledValues = $derived(toValues(value));
	const values = $derived(value !== undefined ? controlledValues : internalValues);

	// The query the primitive filters on: the trimmed input. In single mode
	// the field shows the selected label on open, which is an exact match, so
	// no create row appears until the user types past it.
	const query = $derived(inputValue.trim());
	const createItem = $derived.by<ComboboxItemData | null>(() => {
		if (!onCreate || query === '') return null;
		const lower = query.toLocaleLowerCase();
		const exists = items.some((item) => itemLabel(item).toLocaleLowerCase() === lower);
		return exists ? null : { value: CREATE_VALUE, label: query };
	});

	const itemsByValue = $derived.by(() => {
		const map = new Map<string, ComboboxItemData>();
		for (const item of items) map.set(itemValue(item), item);
		// Rows hand the primitive the item they were rendered from; the create
		// row's carries the query it stands for.
		if (createItem) map.set(CREATE_VALUE, createItem);
		return map;
	});
	const selectedItems = $derived(
		values.map((v) => itemsByValue.get(v)).filter(Boolean) as ComboboxItemData[],
	);

	// What the list shows: the items less the chips when `hideSelected`, plus
	// the create row last, so Enter picks a real match while one exists and
	// only creates once nothing matches.
	const hideChecked = $derived(hideSelected && isMultiple);
	const listItems = $derived.by<readonly ComboboxItemData[]>(() => {
		const visible = hideChecked ? items.filter((item) => !values.includes(itemValue(item))) : items;
		return createItem ? [...visible, createItem] : visible;
	});
	const allSelected = $derived(
		hideChecked && query === '' && items.length > 0 && listItems.length === 0,
	);

	// Base UI hands back the item(s); the public API speaks in values. A pick
	// on the create row is not a selection: it asks the consumer for the item,
	// and selects whatever comes back.
	// Svelte: props are read when called, so onCreate needs no ref.
	const handleValueChange = (next: ComboboxItemData[] | ComboboxItemData | null) => {
		const picked = Array.isArray(next) ? next : next == null ? [] : [next];
		const created = picked.find(isCreateItem);
		let nextValues = picked.filter((item) => !isCreateItem(item)).map(itemValue);
		if (created) {
			const made = onCreate?.(itemLabel(created));
			if (made == null) {
				// Nothing to select: a single field keeps its pick.
				if (!isMultiple) return;
			} else {
				nextValues = [...nextValues, itemValue(made)];
			}
		}
		if (isMultiple) {
			// The primitive only knows the values that have an item. A value
			// whose item isn't loaded stays selected, in its place; new picks
			// go last.
			const pickedSet = new Set(nextValues);
			const kept = values.filter((v) => !itemsByValue.has(v) || pickedSet.has(v));
			const keptSet = new Set(kept);
			nextValues = [...kept, ...nextValues.filter((v) => !keptSet.has(v))];
		}
		const out = (isMultiple ? nextValues : (nextValues[0] ?? '')) as ComboboxValue<Multiple>;
		if (value === undefined) internalValues = nextValues;
		// Svelte: `value` takes the change too, so a parent that binds it gets it, as in
		// select-base; upstream's parent takes it from onValueChange instead.
		value = out;
		onValueChange?.(out);
	};

	// The create row must survive the filter that hides every other miss.
	// Without a consumer filter the primitive's own collator match is kept.
	const { contains } = ComboboxPrimitive.useFilter();
	const filterFn = $derived.by(() => {
		if (!filter && !createItem) return undefined;
		const match = filter
			? (item: ComboboxItemData, q: string) => filter(item as T, q)
			: (item: ComboboxItemData, q: string) => contains(item, q, itemLabel);
		return (item: ComboboxItemData, q: string) => isCreateItem(item) || match(item, q);
	});

	const createRow = $derived(createItem ? createLabel(query) : null);

	setComboboxContext({
		get values() {
			return values;
		},
		get multiple() {
			return isMultiple;
		},
		get inputValue() {
			return inputValue;
		},
		get open() {
			return open;
		},
		actionsRef,
		anchorRef,
		get disabled() {
			return disabled;
		},
		get itemsByValue() {
			return itemsByValue;
		},
		get createRow() {
			return createRow;
		},
		get allSelected() {
			return allSelected;
		},
		get highlight() {
			return highlight;
		},
	});

	// Always controlled; "" (no selection) maps to Base UI's null. The
	// value shape follows `multiple`, which the primitive's generics
	// can't express from a boolean prop — hence the cast.
	// Svelte: `value` and `open` bind through setters that do nothing, so the
	// primitive's own writes are dropped and both stay here (PORTING.md,
	// "Controlled roots").
	const primitiveValue = $derived(
		(isMultiple ? selectedItems : (selectedItems[0] ?? null)) as never,
	);
</script>

<!-- A size prop pins the whole compound (field + portalled popup — Svelte
     context crosses portals) to one step of the ladder. -->
{#snippet root()}
	<!-- Non-modal: the page keeps scrolling and the Positioner tracks the
	     anchor, so the popup follows its field instead of detaching. -->
	<ComboboxPrimitive.Root
		items={listItems}
		multiple={isMultiple}
		bind:value={() => primitiveValue, () => {}}
		onValueChange={handleValueChange as never}
		isItemEqualToValue={(a: ComboboxItemData, b: ComboboxItemData) => itemValue(a) === itemValue(b)}
		itemToStringLabel={itemLabel}
		itemToStringValue={itemValue}
		filter={filterFn}
		bind:open={() => open, () => {}}
		onOpenChange={(next, details) => {
			// Hold the unmount for the exit spring; the content releases it.
			if (!next) details.preventUnmountOnClose();
			open = next;
		}}
		onInputValueChange={(next) => (inputValue = next)}
		{actionsRef}
		autoHighlight={ALWAYS_HIGHLIGHT}
		onItemHighlighted={(item, details) =>
			(highlight =
				item === undefined
					? null
					: {
							index: details.index,
							keyboard: details.reason !== 'pointer',
							auto: details.reason === 'none',
						})}
		{disabled}
		{name}
		{required}
		modal={false}
	>
		{@render children()}
	</ComboboxPrimitive.Root>
	<!-- The field stays live under the open list: typing, chips, clear. -->
	<PopupShield {open} anchor={() => anchorEl} />
{/snippet}

{#if size}
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
