<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (SelectHit) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';

	/** The whole selection cell is the box's hit area: padding included, from
	 *  the row's top rule to its bottom one. It cancels the cell's padding with
	 *  negative margins and puts it back as its own, so the row keeps its size.
	 *  `group/field` lets the box darken its border while the area is hovered,
	 *  as it does inside a Field. */
	interface SelectHitProps extends HTMLAttributes<HTMLSpanElement> {
		disabled?: boolean;
		onToggle: () => void;
		/** A press in the cell, apart from any handed down by a Tooltip. */
		onPress?: (e: PointerEvent & { currentTarget: EventTarget & HTMLSpanElement }) => void;
		children: Snippet;
	}

	// Svelte: a Tooltip's trigger props (its hover and focus handlers) come in through the spread.
	let {
		disabled,
		onToggle,
		onPress,
		onclick,
		onpointerdown,
		class: className,
		children,
		...props
	}: SelectHitProps = $props();
</script>

<span
	data-select-hit=""
	{...props}
	onpointerdown={(e) => {
		onpointerdown?.(e);
		if (!disabled) onPress?.(e);
	}}
	onclick={(e) => {
		onclick?.(e);
		// The box handles its own clicks; this catches the rest of the cell.
		// A handler above that took the click (a range) prevents it.
		if (disabled || e.defaultPrevented || (e.target as Element).closest('[role=checkbox]')) return;
		onToggle();
	}}
	class={cn(
		'group/field -mx-2 my-[calc(-1*var(--table-cell-py))] flex select-none px-2 py-(--table-cell-py)',
		!disabled && 'cursor-pointer',
		className,
	)}
>
	<!-- The box is shorter than the line box, so it sits in a 1lh cell to
	     keep the row on the ladder. -->
	<span class="flex h-[1lh] items-center">{@render children()}</span>
</span>
