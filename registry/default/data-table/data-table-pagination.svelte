<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (DataTablePagination) -->
<script lang="ts" module>
	import type { Table as TanStackTable } from '@tanstack/table-core';
	import type { SizeVariant } from '#lib/size-context/index.js';

	export interface DataTablePaginationProps<TData> {
		table: TanStackTable<TData>;
		/** The choices in the rows-per-page menu; an empty array hides it. The
		 *  current page size is always among them. @default [10, 20, 50] */
		pageSizes?: number[];
		size?: SizeVariant;
		class?: string;
	}

	/** The row count (the page's against the whole, "10 / 35 rows", when
	 *  there is more than one page; or the selection, once there is one) on
	 *  the left, the page and the previous / next arrows on the right. */
	const DEFAULT_PAGE_SIZES = [10, 20, 50];
</script>

<script lang="ts" generics="TData">
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { SizeProvider, useSize } from '#lib/size-context/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import {
		Select,
		SelectContent,
		SelectItem,
		SelectTrigger,
	} from '#lib/components/ui/select/index.js';
	import { selectedRows } from './data-table.svelte.js';

	let {
		table,
		pageSizes = DEFAULT_PAGE_SIZES,
		size,
		class: className,
	}: DataTablePaginationProps<TData> = $props();
	const sizeClasses = useSize(() => size);
	const icons = useIcons();
	const Prev = $derived(icons['arrow-left']);
	const Next = $derived(icons['arrow-right']);
	const iconSize = $derived(sizeClasses.variant === 'compact' ? 'icon-compact' : 'icon');
	const total = $derived(table.getFilteredRowModel().rows.length);
	const selected = $derived(selectedRows(table.getFilteredSelectedRowModel()).length);
	const pageCount = $derived(Math.max(1, table.getPageCount()));
	const page = $derived(Math.min(table.getState().pagination.pageIndex + 1, pageCount));
	const pageSize = $derived(table.getState().pagination.pageSize);
	const sizes = $derived(
		pageSizes.length ? [...new Set([...pageSizes, pageSize])].sort((a, b) => a - b) : [],
	);
</script>

{#snippet bar()}
	<div
		class={cn(
			'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 tabular-nums text-muted-foreground',
			sizeClasses.text,
			className,
		)}
	>
		<!-- 8px in, on the selection checkbox's line, like the search icon. -->
		<span aria-live="polite" class="pl-2">
			{selected > 0
				? `${selected} of ${total} ${total === 1 ? 'row' : 'rows'} selected`
				: pageCount > 1
					? // The rows this page shows against the result: "10 / 35 rows".
						`${Math.max(0, Math.min(pageSize, total - (page - 1) * pageSize))} / ${total} rows`
					: `${total} ${total === 1 ? 'row' : 'rows'}`}
		</span>
		<!-- On a narrow bar the two groups wrap as wholes; their words don't. -->
		<div class="flex flex-wrap items-center gap-x-4 gap-y-2 whitespace-nowrap">
			{#if sizes.length > 0}
				<!-- A borderless select, so it reads as part of the sentence. -->
				<span class="flex items-center gap-1">
					Rows per page
					<Select value={String(pageSize)} onValueChange={(v) => table.setPageSize(Number(v))}>
						<SelectTrigger
							variant="borderless"
							aria-label="Rows per page"
							class="w-auto min-w-0 gap-1 px-2"
						/>
						<SelectContent>
							{#each sizes as n, i (n)}
								<SelectItem value={String(n)} index={i}>
									{String(n)}
								</SelectItem>
							{/each}
						</SelectContent>
					</Select>
				</span>
			{/if}
			<span class="flex items-center gap-1">
				<span>
					Page {page} of {pageCount}
				</span>
				<!-- The arrows share one gliding tooltip. -->
				<TooltipGroup>
					<Tooltip content="Previous page">
						{#snippet children(props)}
							<Button
								{...props}
								variant="ghost"
								size={iconSize}
								aria-label="Previous page"
								onclick={() => table.previousPage()}
								disabled={!table.getCanPreviousPage()}
							>
								<Prev />
							</Button>
						{/snippet}
					</Tooltip>
					<Tooltip content="Next page">
						{#snippet children(props)}
							<Button
								{...props}
								variant="ghost"
								size={iconSize}
								aria-label="Next page"
								onclick={() => table.nextPage()}
								disabled={!table.getCanNextPage()}
							>
								<Next />
							</Button>
						{/snippet}
					</Tooltip>
				</TooltipGroup>
			</span>
		</div>
	</div>
{/snippet}

{#if size}
	<SizeProvider {size}>{@render bar()}</SizeProvider>
{:else}
	{@render bar()}
{/if}
