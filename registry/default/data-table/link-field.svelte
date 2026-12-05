<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (LinkField) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import CellTextEditor from './cell-text-editor.svelte';

	/** A text field that reads as a link at rest: a click on the text follows
	 *  it, a click beside it (anywhere else in the cell, the right padding
	 *  included) swaps in the editor with the caret at the end. F2 on the
	 *  focused link edits too. Leaving the editor shows the link again. */
	let {
		boxRef = $bindable(null),
		onFocus,
		onBlur,
		label,
		value,
		href,
		placeholder,
		onChange,
	}: {
		boxRef?: HTMLDivElement | null;
		onFocus: () => void;
		onBlur: () => void;
		label: string;
		value: string;
		href: string;
		placeholder?: string;
		onChange: (value: string) => void;
	} = $props();

	const sizeClasses = useSize();
	let editing = $state(false);
</script>

<!-- The row's full height and the cell's right padding, so a click
     anywhere beside the text edits, even when a long address fills
     the column. -->
<div
	bind:this={boxRef}
	onfocusin={onFocus}
	onfocusout={onBlur}
	data-cell-editor=""
	role="presentation"
	onclick={(e) => {
		if (!editing && !(e.target as Element).closest('a')) editing = true;
	}}
	class={cn(
		'relative -my-(--table-cell-py) flex h-[calc(1lh+2*var(--table-cell-py))] min-w-0 cursor-text items-center',
		sizeClasses.variant === 'compact' ? '-mr-2.5 pr-2.5' : '-mr-3 pr-3',
	)}
>
	{#if editing}
		<div class="relative h-[1lh] min-w-0 flex-1">
			<CellTextEditor {label} {value} {placeholder} {onChange} onDone={() => (editing = false)} />
		</div>
	{:else}
		<a
			{href}
			onkeydown={(e) => {
				if (e.key === 'F2') {
					e.preventDefault();
					editing = true;
				}
			}}
			aria-keyshortcuts="F2"
			class={cn(
				'min-w-0 cursor-pointer truncate underline decoration-foreground/30 underline-offset-2',
				'transition-colors duration-80 hover:decoration-foreground',
			)}
		>
			{value || placeholder}
		</a>
	{/if}
</div>
