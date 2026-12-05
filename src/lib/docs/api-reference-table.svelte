<!-- Ported from mickadesign/fluid-functionalism lib/docs/ApiReferenceTable.tsx @ 6c7bfa59 (ApiReferenceTable) -->
<script lang="ts" module>
	/** A row of the reference: a group (a component, a hook) with its props
	 *  under it, or one prop. */
	interface ApiRow {
		id: string;
		name: string;
		type: string;
		default: string;
		description: string;
		children?: ApiRow[];
	}
</script>

<script lang="ts">
	import {
		useDataTable,
		DataTable,
		DataTableSearch,
		renderSnippet,
		type ColumnDef,
	} from '#lib/components/ui/data-table/index.js';
	import type { Row } from '@tanstack/table-core';
	import { fontWeights } from '#lib/font-weight.js';
	import type { ApiTable } from './api/types.js';
	import Description from './description.svelte';
	import DocSectionTitle from './doc-section-title.svelte';

	/** A long API reference as the library's own DataTable: each group is a
	 *  row that opens into its props (sub-rows), the ones marked
	 *  `collapsed: true` closed at first, and one search covers them all. */
	let { groups, title }: { groups: ApiTable[]; title?: string } = $props();

	const columns: ColumnDef<ApiRow>[] = [
		{
			accessorKey: 'name',
			header: 'Prop',
			cell: ({ row }) => renderSnippet(nameCell, row),
			// 32px past what its names need: the longest sat tight against Type.
			meta: { filter: false, lines: 'wrap', className: 'min-w-57' },
		},
		{
			accessorKey: 'type',
			header: 'Type',
			cell: ({ row }) => renderSnippet(codeCell, row.original.type),
			meta: { filter: false, lines: 'wrap', className: 'min-w-32 text-muted-foreground' },
		},
		{
			accessorKey: 'default',
			header: 'Default',
			cell: ({ row }) => renderSnippet(codeCell, row.original.default),
			// A floor: "the page size" on three lines read as a column squeezed.
			meta: { filter: false, lines: 'wrap', className: 'min-w-20 text-muted-foreground' },
		},
		{
			accessorKey: 'description',
			header: 'Description',
			cell: ({ row }) => renderSnippet(descriptionCell, row.original.description),
			meta: { filter: false, lines: 'wrap', className: 'w-full min-w-48 text-muted-foreground' },
		},
	];

	const data = $derived<ApiRow[]>(
		groups.map((group) => ({
			id: group.title,
			name: group.title,
			type: '',
			default: '',
			description: group.description ?? '',
			children: group.props.map((prop) => ({
				id: `${group.title}/${prop.name}`,
				name: prop.name,
				type: prop.type,
				default: prop.default ?? '',
				description: prop.description,
			})),
		})),
	);
	const table = useDataTable(() => ({
		data,
		columns,
		getRowId: (row) => row.id,
		getSubRows: (row) => row.children,
		// Every group on one page.
		pageSize: groups.length,
		enableSorting: false,
		enableColumnPinning: false,
		initialState: {
			expanded: Object.fromEntries(
				groups.filter((g) => g.collapsed !== true).map((g) => [g.title, true]),
			),
		},
	}));
	let rootRef = $state<HTMLDivElement | null>(null);
</script>

{#snippet nameCell(row: Row<ApiRow>)}
	{#if row.original.children}
		<span class="text-foreground" style:font-variation-settings={fontWeights.semibold}>
			{row.original.name}
			<!-- How much is under it, while it is closed. -->
			{#if !row.getIsExpanded()}
				<span
					class="ml-2 font-mono text-site-caption text-muted-foreground"
					style:font-variation-settings={fontWeights.normal}
				>
					{row.original.children.length}
				</span>
			{/if}
		</span>
	{:else}
		<span class="font-mono text-site-caption text-foreground">{row.original.name}</span>
	{/if}
{/snippet}

{#snippet codeCell(text: string)}
	<span class="font-mono text-site-caption [overflow-wrap:anywhere]">{text}</span>
{/snippet}

{#snippet descriptionCell(text: string)}
	<Description {text} />
{/snippet}

<div bind:this={rootRef} class="flex w-full flex-col gap-2">
	<!-- The section's heading is the table's title: on one row with the
	     search, the two share a center line. -->
	<div class="flex items-center gap-2">
		{#if title !== undefined}<DocSectionTitle>{title}</DocSectionTitle>{/if}
		<span class="ml-auto"></span>
		<DataTableSearch {table} placeholder="Search the API…" />
	</div>
	<!-- A reference is read, not worked: no fill follows the pointer.
	     A group opens from anywhere on its row, through its own chevron,
	     so it moves the way the table opens rows. -->
	<DataTable
		{table}
		resizeColumns
		empty={{ title: 'No props match' }}
		rowHover={false}
		onRowClick={(row) => {
			if (!row.getCanExpand()) return;
			rootRef
				?.querySelector<HTMLElement>(
					`tbody tr[data-row-id="${CSS.escape(row.id)}"] button[aria-expanded]`,
				)
				?.click();
		}}
	/>
</div>
