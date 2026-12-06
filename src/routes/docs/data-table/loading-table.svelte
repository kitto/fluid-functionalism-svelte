<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/demo-data.tsx @ 033f95e7 (LoadingTable) -->
<script lang="ts">
	import { useDataTable, DataTable, DataTableTitle } from '#lib/components/ui/data-table/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { PAYMENTS } from './demo-data.js';
	import { sortOnlyColumns } from './columns.js';

	/** Skeleton rows while a request runs. The section opens held in loading,
	 *  so the skeletons can be looked at; the button lands the data, then
	 *  starts the load again. */
	const data = PAYMENTS.slice(0, 5);
	let loading = $state(true);
	const table = useDataTable(() => ({ data, columns: sortOnlyColumns }));
</script>

<div class="flex w-full flex-col gap-2">
	<div class="mb-1 flex flex-wrap items-center gap-1">
		<DataTableTitle as="h3" {table} class="font-heading-display">Payments</DataTableTitle>
		<span class="ml-auto"></span>
		<Button variant="tertiary" onclick={() => (loading = !loading)}>
			{loading ? 'Finish loading' : 'Load again'}
		</Button>
	</div>
	<DataTable {table} {loading} loadingRows={5} />
</div>
