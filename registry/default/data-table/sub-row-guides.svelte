<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (SubRowGuides) -->
<script lang="ts">
	import type { Row } from '@tanstack/table-core';
	import { cn } from '#lib/utils.js';

	/** The tree line under an open row: a 1px rule dropped from the center of
	 *  the parent's chevron through every row below it, so a sub-row reads as
	 *  its parent's without a fill of its own (a fill would cover the hover
	 *  and selection drawn behind the table). Sub-rows don't indent: their
	 *  text lines up with the parent's, past the chevron's slot, which the
	 *  line runs through at every depth. Placed from the cell's left padding,
	 *  `--expander-pl`, which the table sets. */
	let {
		row,
		expanded,
		grouped,
		alignTop,
	}: {
		row: Row<unknown>;
		expanded: boolean;
		/** The next row is a sub-row too: the line runs on into it. */
		grouped: boolean;
		alignTop: boolean;
	} = $props();

	// The center of the chevron's 24px slot (12px in, less the rule's half).
	const x = 'calc(var(--expander-pl) + 11.5px)';
	const rule = 'pointer-events-none absolute w-px bg-border';
	const chevron = $derived(row.subRows.length > 0);
</script>

{#if row.depth > 0}
	{#if chevron}
		<!-- A sub-row with a chevron of its own: the line stops 6px above
		     it rather than running through it (nothing, in a row no taller
		     than the chevron and its gaps). -->
		<span
			aria-hidden="true"
			class={cn(
				rule,
				'top-0',
				alignTop
					? 'h-[max(0px,calc(var(--table-cell-py)+0.5lh-18px))]'
					: 'bottom-[calc(50%+18px)]',
			)}
			style:left={x}
		></span>
	{:else}
		<!-- Each row's piece covers its own bottom rule (a pinned cell's fill
		     would paint over a piece reaching up from the row below); the
		     group's last row stops 8px short of its rule. -->
		<span
			aria-hidden="true"
			class={cn(rule, 'top-0', grouped ? '-bottom-px' : 'bottom-2')}
			style:left={x}
		></span>
	{/if}
{/if}
{#if chevron && (expanded || (row.depth > 0 && grouped))}
	<!-- From 6px under the chevron (12px, half its 24px, + 6) to the
	     row's bottom: an open row's own line, or its parent's picking up
	     again under a closed sub-row's chevron. -->
	<span
		aria-hidden="true"
		class={cn(
			rule,
			'-bottom-px',
			alignTop ? 'top-[calc(var(--table-cell-py)+0.5lh+18px)]' : 'top-[calc(50%+18px)]',
		)}
		style:left={x}
	></span>
{/if}
