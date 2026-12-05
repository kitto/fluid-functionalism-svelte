<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (DataTableTitle) -->
<script lang="ts" module>
	import type { HTMLAttributes } from 'svelte/elements';
	import type { Table as TanStackTable } from '@tanstack/table-core';
	import type { SizeVariant } from '#lib/size-context/index.js';

	export interface DataTableTitleProps extends HTMLAttributes<HTMLHeadingElement> {
		/** The heading level. @default "h1" */
		as?: 'h1' | 'h2' | 'h3';
		/** The table it names: with a selection column, the title steps in to
		 *  start where the first data column does (past the 28px column of
		 *  boxes), the edge it shares with the table when there are none. */
		table?: TanStackTable<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
		size?: SizeVariant;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { typeClass, useSize } from '#lib/size-context/index.js';
	import { leadingGutter } from './data-table.svelte.js';

	/** The table's heading, on the toolbar's row: the page-title role of the
	 *  type scale (28px, 24 compact), semibold. Optional. */
	let {
		as: tag = 'h1',
		table,
		size,
		class: className,
		style,
		children,
		...props
	}: DataTableTitleProps = $props();

	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	// Looked up among the columns (getColumn warns about a missing id).
	const gutter = $derived(table ? leadingGutter(table) : undefined);
</script>

<svelte:element
	this={tag}
	data-slot="data-table-title"
	class={cn(
		typeClass('display', compact ? 'compact' : 'default'),
		'text-foreground',
		gutter,
		className,
	)}
	style="font-variation-settings: {fontWeights.semibold};{style ? ` ${style}` : ''}"
	{...props}
>
	{@render children?.()}
</svelte:element>
