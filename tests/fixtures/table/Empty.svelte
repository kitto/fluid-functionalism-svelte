<!-- Fixture for tests/ui-polish.test.ts: upstream's `Empty`. -->
<script lang="ts">
	import {
		Table,
		TableBody,
		TableEmpty,
		TableHead,
		TableHeader,
		TableRow,
	} from '#lib/components/ui/table/index.js';

	let { size }: { size?: 'compact' } = $props();
</script>

<Table {size}>
	<TableHeader>
		<TableRow>
			<TableHead>Name</TableHead>
			<TableHead>Role</TableHead>
		</TableRow>
	</TableHeader>
	<TableBody>
		<TableEmpty columns={2} title="No members yet" description="People you invite show up here.">
			{#snippet action()}
				<button type="button">Invite</button>
			{/snippet}
		</TableEmpty>
	</TableBody>
</Table>
