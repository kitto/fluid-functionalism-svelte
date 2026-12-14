<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (TablePreview) -->
<script lang="ts">
	import {
		Table,
		TableHeader,
		TableBody,
		TableRow,
		TableHead,
		TableCell,
	} from '#lib/components/ui/table/index.js';
	import { useBentoTile } from '../bento-tile-context.js';
	import { TABLE_COLUMNS, TABLE_ROWS } from '../demo-data.js';

	const inTile = useBentoTile();
	// 4 rows fit a tile's stage; the /demo stage and the
	// /compare pair keep all 7, matching the shadcn original.
	const rows = inTile ? TABLE_ROWS.slice(0, 4) : TABLE_ROWS;
</script>

<div class="w-full max-w-[420px]">
	<Table>
		<TableHeader>
			<TableRow>
				{#each TABLE_COLUMNS as col (col)}
					<TableHead>{col}</TableHead>
				{/each}
			</TableRow>
		</TableHeader>
		<TableBody>
			{#each rows as row, i (row[0])}
				<TableRow index={i}>
					{#each row as cell (cell)}
						<TableCell>{cell}</TableCell>
					{/each}
				</TableRow>
			{/each}
		</TableBody>
	</Table>
</div>
