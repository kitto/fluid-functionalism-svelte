<!-- Ported from mickadesign/fluid-functionalism app/docs/data-table/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte (code.ts). The Playground section is not ported
	// (playgrounds are out of v1).
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { apiReference } from '#lib/docs/api/data-table.js';
	import TeamTable from './team-table.svelte';
	import ViewsTable from './views-table.svelte';
	import TasksTable from './tasks-table.svelte';
	import FilesTable from './files-table.svelte';
	import ChangelogTable from './changelog-table.svelte';
	import ReorderTable from './reorder-table.svelte';
	import FrozenTable from './frozen-table.svelte';
	import FiltersTable from './filters-table.svelte';
	import ColumnsTable from './columns-table.svelte';
	import SortableTable from './sortable-table.svelte';
	import SearchTable from './search-table.svelte';
	import LoadingTable from './loading-table.svelte';
	import KeyboardShortcuts from './keyboard-shortcuts.svelte';
	import {
		changelogCode,
		columnsCode,
		filesCode,
		filtersCode,
		frozenCode,
		loadingCode,
		reorderCode,
		searchCode,
		sortCode,
		tasksCode,
		teamCode,
		viewsCode,
	} from './code.js';
</script>

<DocPage
	title="DataTable"
	slug="data-table"
	description="A table that works like a spreadsheet: sort, filter, select and edit rows in place, all from the keyboard. Add only the parts you use."
>
	<DocSection title="Selection and actions">
		<p class="text-site-body text-muted-foreground">
			Select a few people, then press ⌘K to act on all of them at once. Right-click a row for its
			menu, or add a filter on a column. Remove someone, then press ⌘Z in the table to bring them
			back.
		</p>
		<ComponentPreview code={teamCode}>
			<TeamTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Filters">
		<p class="text-site-body text-muted-foreground">
			4 kinds of filter, one per kind of column: text, a few values, a number range, a range of
			days. Each filter is a chip above the table: click a part to change it, or the × to remove it.
		</p>
		<ComponentPreview code={filtersCode}>
			<FiltersTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Saved views">
		<p class="text-site-body text-muted-foreground">
			A view is the table's state, named: filters, sort and visible columns. Save one, then switch
			between them.
		</p>
		<ComponentPreview code={viewsCode}>
			<ViewsTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Editable cells">
		<p class="text-site-body text-muted-foreground">
			6 editors, each one the cell itself: click a cell to edit it, press Enter or Esc to leave.
			Filters follow each editor: a number range on Points, a range of days on Due.
		</p>
		<ComponentPreview code={tasksCode}>
			<TasksTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Resizing and reordering columns">
		<p class="text-site-body text-muted-foreground">
			Drag a column's right edge to resize it, and drag a header to move it. From the keyboard: ← /
			→ on a focused edge steps its width by 16px, Alt + ← / → on a focused header moves its column.
		</p>
		<ComponentPreview code={columnsCode}>
			<ColumnsTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Frozen columns">
		<p class="text-site-body text-muted-foreground">
			Scroll sideways: the boxes and the first column stay on the left, the row menus on the right.
			A hairline marks each frozen edge while content passes under it. Open a header's menu to
			freeze the columns up to it.
		</p>
		<ComponentPreview code={frozenCode}>
			<FrozenTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Reordering rows">
		<p class="text-site-body text-muted-foreground">
			Drag a row by its handle, or press Alt + ↑ / ↓ on the row under the pointer or holding focus.
			Select a few and drag one to move them together: every row you carry shows in the drag, where
			it was. While a column sorts the table, dropping a row (or pressing the keys) asks whether to
			remove the sort first.
		</p>
		<ComponentPreview code={reorderCode}>
			<ReorderTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Sub-rows">
		<p class="text-site-body text-muted-foreground">
			A folder opens into its files. Click a chevron, or press → on a row and ← to close it.
		</p>
		<ComponentPreview code={filesCode}>
			<FilesTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Wrapped text">
		<p class="text-site-body text-muted-foreground">
			Long text runs onto as many lines as it needs, and the row reads from the top.
		</p>
		<ComponentPreview code={changelogCode}>
			<ChangelogTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Sorting">
		<p class="text-site-body text-muted-foreground">
			Click a column header for its menu: sort either way, add a filter, move the column, or freeze
			the columns up to it. Shift-click a second header to sort by both. The arrow turns over
			instead of swapping.
		</p>
		<ComponentPreview code={sortCode}>
			<SortableTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Search and empty">
		<p class="text-site-body text-muted-foreground">
			Without a column, the search covers them all. When nothing matches, the body keeps its height
			and says so.
		</p>
		<ComponentPreview code={searchCode}>
			<SearchTable />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Loading">
		<p class="text-site-body text-muted-foreground">
			While a request runs, each cell holds a skeleton the size of its text. When the data lands,
			every skeleton fades out as its cell fades in, so nothing jumps and no cell sits empty.
			Requests that finish within 160ms never show one. This table is held in loading: press Finish
			loading to land its rows.
		</p>
		<ComponentPreview code={loadingCode}>
			<LoadingTable />
		</ComponentPreview>
	</DocSection>

	<!-- The heading sits on the table's own toolbar row, with its search. -->
	<DocSection>
		<KeyboardShortcuts
			title="Keyboard"
			description="The rows work like a spreadsheet's: 20 shortcuts, grouped by what they act on."
		/>
	</DocSection>

	<!-- The heading sits on the table's own toolbar row, with its search. -->
	<DocSection>
		<PropsTable groups={apiReference} title="API Reference" />
	</DocSection>
</DocPage>
