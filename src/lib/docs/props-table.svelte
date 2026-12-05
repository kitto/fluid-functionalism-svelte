<!-- Ported from mickadesign/fluid-functionalism lib/docs/PropsTable.tsx @ 6c7bfa59 (PropsTable) -->
<script lang="ts">
	import { fontWeights } from '#lib/font-weight.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import PropRow from './props-row.svelte';
	import ApiReferenceTable from './api-reference-table.svelte';
	import type { ApiTable, PropDef } from './api/types.js';

	type PropsTableProps =
		| { props: PropDef[]; groups?: never; title?: never }
		/** Several groups in ONE table, each under a heading row, so the columns
		 *  line up from group to group (separate tables size theirs apart). */
		| { groups: ApiTable[]; props?: never; title?: string };

	let { props, groups, title }: PropsTableProps = $props();

	// A reference long enough to fold its groups (ApiTable `collapsed`) is
	// the library's own DataTable, each group a row with its props under it.
	const folds = $derived(groups?.some((group) => group.collapsed !== undefined) ?? false);

	const all = $derived(groups ? groups.flatMap((g) => g.props) : (props ?? []));
	// Horizontal ScrollArea gives narrow viewports the shape-system scrollbar +
	// a scroll-fade-x edge; min-w keeps columns legible before it scrolls.
	// Drop the Default column when nothing has a default (e.g. token references,
	// or a table where every prop is required) — an all-"—" column is noise.
	const showDefault = $derived(all.some((prop) => prop.default !== undefined));
	const columns = $derived(showDefault ? 4 : 3);
</script>

{#if folds && groups}
	<ApiReferenceTable {groups} {title} />
{:else}
	<ScrollArea orientation="horizontal" viewportClassName="scroll-fade-x" class="w-full">
		<table
			class="w-full min-w-[520px] text-site-body border-collapse [&_th:first-child]:pl-0 [&_td:first-child]:pl-0"
		>
			<thead>
				<tr class="border-b border-border">
					<th
						class="px-3 py-2 text-left text-foreground"
						style:font-variation-settings={fontWeights.semibold}
					>
						Prop
					</th>
					<!-- A floor here too: types break anywhere, and without one
				     the descriptions took the room and left them a word wide. -->
					<th
						class="min-w-32 px-3 py-2 text-left text-foreground"
						style:font-variation-settings={fontWeights.semibold}
					>
						Type
					</th>
					{#if showDefault}
						<th
							class="px-3 py-2 text-left text-foreground"
							style:font-variation-settings={fontWeights.semibold}
						>
							Default
						</th>
					{/if}
					<!-- A floor for the column people read: a long prop or type
				     wraps before the descriptions get squeezed. -->
					<th
						class="min-w-64 px-3 py-2 text-left text-foreground"
						style:font-variation-settings={fontWeights.semibold}
					>
						Description
					</th>
				</tr>
			</thead>
			{#if groups}
				{#each groups as group (group.title)}
					<tbody>
						<tr>
							<th
								scope="rowgroup"
								colspan={columns}
								class="pb-2 pt-6 text-left text-site-subtitle text-foreground"
								style:font-variation-settings={fontWeights.semibold}
							>
								{group.title}
							</th>
						</tr>
						{#each group.props as prop (prop.name)}
							<PropRow {prop} {showDefault} />
						{/each}
					</tbody>
				{/each}
			{:else}
				<tbody>
					{#each all as prop (prop.name)}
						<PropRow {prop} {showDefault} />
					{/each}
				</tbody>
			{/if}
		</table>
	</ScrollArea>
{/if}
