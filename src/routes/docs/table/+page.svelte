<!-- Ported from mickadesign/fluid-functionalism app/docs/table/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import {
		Table,
		TableBody,
		TableCell,
		TableEmpty,
		TableHead,
		TableHeader,
		TableRow,
	} from '#lib/components/ui/table/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { emptyProps, rowProps, tableProps } from '#lib/docs/api/table.js';
	import { basicCode, emptyCode } from './code.js';
</script>

<svelte:head>
	<title>Table · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Table"
	slug="table"
	description="Data table with row hover effects and semantic markup."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<div class="w-full">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Name</TableHead>
							<TableHead>Role</TableHead>
							<TableHead>Status</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						<TableRow index={0}>
							<TableCell>Alice</TableCell>
							<TableCell>Engineer</TableCell>
							<TableCell>Active</TableCell>
						</TableRow>
						<TableRow index={1}>
							<TableCell>Bob</TableCell>
							<TableCell>Designer</TableCell>
							<TableCell>Away</TableCell>
						</TableRow>
						<TableRow index={2}>
							<TableCell>Carol</TableCell>
							<TableCell>Manager</TableCell>
							<TableCell>Active</TableCell>
						</TableRow>
					</TableBody>
				</Table>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Empty">
		<ComponentPreview code={emptyCode}>
			<div class="w-full">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Name</TableHead>
							<TableHead>Role</TableHead>
							<TableHead>Status</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						<TableEmpty
							columns={3}
							title="No members yet"
							description="People you invite show up here."
						>
							{#snippet action()}
								<Button variant="secondary" size="compact">Invite people</Button>
							{/snippet}
						</TableEmpty>
					</TableBody>
				</Table>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — Table">
		<PropsTable props={tableProps} />
	</DocSection>

	<DocSection title="API Reference — TableRow">
		<PropsTable props={rowProps} />
	</DocSection>

	<DocSection title="API Reference — TableEmpty">
		<PropsTable props={emptyProps} />
	</DocSection>
</DocPage>
