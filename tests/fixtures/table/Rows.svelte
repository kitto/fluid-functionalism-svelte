<!-- Fixture for tests/fluid-hover-row-renders.test.ts: upstream's twelve-row Table. -->
<script lang="ts">
	import { Table, TableBody, TableCell, TableRow } from '#lib/components/ui/table/index.js';
</script>

<Table>
	<TableBody>
		{#each { length: 12 }, i (i)}
			<TableRow index={i} data-top={i * 36}>
				<TableCell>Row {i}</TableCell>
			</TableRow>
		{/each}
	</TableBody>
</Table>
