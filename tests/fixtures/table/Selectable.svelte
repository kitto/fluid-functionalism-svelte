<!-- Fixture for tests/table.test.ts: a header and four body rows, some selected. -->
<script lang="ts">
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow,
	} from '#lib/components/ui/table/index.js';

	let {
		selectedIndices = [],
		keepRule = false,
	}: { selectedIndices?: number[]; keepRule?: boolean } = $props();
</script>

<Table {selectedIndices}>
	<TableHeader>
		<TableRow {keepRule}>
			<TableHead>Name</TableHead>
		</TableRow>
	</TableHeader>
	<TableBody>
		{#each { length: 4 }, i (i)}
			<TableRow index={i} data-top={i * 36}>
				<TableCell>Row {i}</TableCell>
			</TableRow>
		{/each}
	</TableBody>
</Table>
