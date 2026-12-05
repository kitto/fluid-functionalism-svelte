<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (SelectEditor) -->
<script lang="ts" module>
	/** A select's trigger content: the column's own cell, drawn by FlexRender. */
	export interface CellDisplay {
		content: unknown;
		context: unknown;
	}
</script>

<script lang="ts">
	import {
		DropdownContent,
		DropdownMenu,
		DropdownTrigger,
	} from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import FlexRender from './flex-render.svelte';
	import BadgeDot from './badge-dot.svelte';
	import {
		CELL_CONTROL,
		SELECT_TRIGGER,
		type DataTableSelectOption,
		type EditHold,
	} from './data-table.svelte.js';

	/** One of a list, from a menu: the trigger is the column's own cell (so a
	 *  badge stays a badge, with the text cursor's place taken by the pointer),
	 *  the menu checks the current option. The open menu holds the row order. */
	let {
		boundary,
		boxRef = $bindable(null),
		hold,
		onFocus,
		onBlur,
		value,
		options,
		label,
		display,
		onChange,
	}: {
		boundary: Element | null;
		boxRef?: HTMLDivElement | null;
		hold: EditHold;
		onFocus: () => void;
		onBlur: () => void;
		value: string;
		options: readonly DataTableSelectOption[];
		label: string;
		display: CellDisplay | undefined;
		onChange: (value: string) => void;
	} = $props();

	const items = $derived(
		options.map((o) => (typeof o === 'string' ? { value: o, label: o } : { label: o.value, ...o })),
	);
	const checked = $derived(items.findIndex((o) => o.value === value));
</script>

<div bind:this={boxRef} onfocusin={onFocus} onfocusout={onBlur} class={CELL_CONTROL}>
	<DropdownMenu onOpenChange={hold.onOpenChange}>
		<DropdownTrigger>
			{#snippet render(props)}
				<button {...props} type="button" aria-label={`${label}: ${value}`} class={SELECT_TRIGGER}>
					{#if display}
						<FlexRender content={display.content} context={display.context} />
					{:else}
						{value}
					{/if}
				</button>
			{/snippet}
		</DropdownTrigger>
		<DropdownContent
			align="start"
			checkedIndex={checked === -1 ? undefined : checked}
			collisionBoundary={boundary}
			collisionPadding={4}
			class="w-56"
		>
			{#each items as option, i (option.value)}
				{@const color = 'color' in option ? option.color : undefined}
				<!-- A badge's dot, so the menu matches the cell. -->
				{#snippet dot()}
					{#if color}<BadgeDot {color} />{/if}
				{/snippet}
				<MenuItem
					index={i}
					label={option.label}
					leading={color ? dot : undefined}
					checked={option.value === value}
					onSelect={() => onChange(option.value)}
				/>
			{/each}
		</DropdownContent>
	</DropdownMenu>
</div>
