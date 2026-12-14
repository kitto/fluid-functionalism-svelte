<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (PlainTextField) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import CellTextEditor from './cell-text-editor.svelte';

	/** The one-line text editor: at rest the cell's own text, cut short with
	 *  an ellipsis (a focusable span, so it never scrolls sideways); a click
	 *  anywhere in the cell, or focus, swaps in the editor. */
	let {
		label,
		value,
		placeholder,
		onChange,
	}: {
		label: string;
		value: string;
		placeholder?: string;
		onChange: (value: string) => void;
	} = $props();

	let editing = $state(false);
</script>

{#if editing}
	<CellTextEditor {label} {value} {placeholder} {onChange} onDone={() => (editing = false)} />
{:else}
	<!-- One line, cut short; an invisible layer over the row's full height
	     (its box is the editor's, not this clipped line) takes clicks
	     anywhere in the cell. -->
	<span
		role="textbox"
		tabindex={0}
		aria-label={label}
		aria-readonly={false}
		onfocus={() => (editing = true)}
		class={cn(
			'block h-[1lh] cursor-text truncate outline-none',
			"before:absolute before:inset-x-0 before:-inset-y-(--table-cell-py) before:content-['']",
			!value && 'text-muted-foreground',
		)}
	>
		{value || placeholder}
	</span>
{/if}
