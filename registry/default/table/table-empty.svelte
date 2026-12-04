<!-- Ported from mickadesign/fluid-functionalism registry/default/table.tsx @ 6c7bfa59 (TableEmpty) -->
<script lang="ts">
	// Rendered in place of the body rows when there are none. Not a fluid hover
	// item (no `index`), so it never lights up.
	import { fontWeights } from '#lib/font-weight.js';
	import type { TableEmptyProps } from './table.svelte.js';

	let {
		columns,
		title,
		description,
		action,
		rows = 3,
		children,
		class: className,
		ref = $bindable(null),
		...props
	}: TableEmptyProps = $props();
</script>

<tr bind:this={ref} data-slot="table-empty" class={className} {...props}>
	<td colspan={columns} class="p-0">
		<!-- A body row is one line box plus the cells' padding and its 1px
		     bottom border, so `rows` of them stay in step with TableCell
		     whatever the ladder step.
		     Pinned to the visible box: sticky at its left edge and as wide
		     as the scroll box (--table-view-w, which DataTable sets), so the
		     message centers on what's in view, not on a table wider than it. -->
		<div
			class="sticky left-0 flex w-(--table-view-w,100%) min-h-[calc(var(--table-empty-rows)*(1lh+2*var(--table-cell-py)+1px))] flex-col items-center justify-center gap-1 px-3 py-4 text-center"
			style:--table-empty-rows={rows}
		>
			{#if title}
				<span class="text-foreground" style:font-variation-settings={fontWeights.semibold}>
					{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
				</span>
			{/if}
			{#if description}
				<span class="text-muted-foreground"
					>{#if typeof description === 'string'}{description}{:else}{@render description()}{/if}</span
				>
			{/if}
			{@render children?.()}
			{#if action}
				<div class="mt-2">{@render action()}</div>
			{/if}
		</div>
	</td>
</tr>
