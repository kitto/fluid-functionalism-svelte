// Ported from mickadesign/fluid-functionalism app/docs/data-table/page.tsx @ d26eb157 (sortCode, searchCode, loadingCode)
// Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ d26eb157 (the demos' code)
// Svelte: the samples are Svelte, and live outside the page because Vite's dependency scan reads
// import lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it. A column's header or cell returns renderComponent / renderSnippet in place of JSX.

export const sortCode = `<script lang="ts">
  import {
    useDataTable, DataTable, DataTableColumnHeader, renderComponent, type ColumnDef,
  } from '$lib/components/ui/data-table';

  const columns: ColumnDef<Payment>[] = [
    {
      accessorKey: 'email',
      header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Email' }),
    },
    {
      accessorKey: 'status',
      header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Status' }),
    },
    {
      accessorKey: 'amount',
      header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Amount' }),
    },
  ];

  const table = useDataTable(() => ({ data: payments, columns }));
</script>

<DataTable {table} />`;

export const searchCode = `<script lang="ts">
  import { useDataTable, DataTable, DataTableSearch } from '$lib/components/ui/data-table';

  const table = useDataTable(() => ({ data: payments, columns }));
</script>

<div class="flex flex-col gap-3">
  <!-- No column: the field searches every column. collapsible={false}
       keeps it open; without it, an empty search folds to a button. -->
  <div class="flex justify-end">
    <DataTableSearch {table} placeholder="Search payments…" collapsible={false} />
  </div>
  <DataTable
    {table}
    empty={{ title: 'No payments match', description: 'Try an email, a status, or an amount.' }}
  />
</div>`;

export const loadingCode = `<script lang="ts">
  import { useDataTable, DataTable } from '$lib/components/ui/data-table';

  const request = useYourRequest();
  const table = useDataTable(() => ({ data: request.data ?? [], columns }));
</script>

<!-- Skeleton rows the size of real ones; set loading back to false with the
     data in place and each cell crossfades from its skeleton. -->
<DataTable {table} loading={request.isLoading} loadingRows={5} />`;

export const teamCode = `<script lang="ts">
  import {
    useDataTable, DataTable, DataTableColumnHeader, DataTableTitle, DataTableSearch, DataTableFilters,
    DataTableFilterChips, DataTableViewOptions, DataTablePagination, DataTableSelectionBar,
    selectColumn, rowActionsColumn, useUndoableRows, renderComponent, renderSnippet, type ColumnDef,
  } from '$lib/components/ui/data-table';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { TooltipGroup } from '$lib/components/ui/tooltip';
  import { Badge } from '$lib/components/ui/badge';

  // Every change is a step: ⌘Z / ⇧⌘Z in the table, or the toast's Undo.
  const history = useUndoableRows(team, { getId: (m) => m.id });
  const remove = (ids: string[]) => {
    const label = \`Removed \${ids.length} people\`;
    const before = history.stepCount;
    history.remove(ids, label);
    // Your app's toast: the step's label and a way back to before it.
    showToast(label, { action: { label: 'Undo', onClick: () => history.undoTo(before) } });
  };
  const makeAdmin = (ids: string[]) =>
    history.apply('Made admins', (rows) => rows.map((m) => (ids.includes(m.id) ? { ...m, role: 'Admin' } : m)));

  const columns: ColumnDef<Member>[] = [
    selectColumn<Member>(),
    { accessorKey: 'name', header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Name' }) },
    { accessorKey: 'email', header: 'Email', meta: { lines: 1 } },
    {
      accessorKey: 'role',
      header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Role' }),
      cell: ({ row }) => renderSnippet(role, row.original),
      // The filter lists the roles with their badge's dot.
      meta: { filter: { type: 'options', options: Object.entries(ROLE_COLOR).map(([value, color]) => ({ value, color })) } },
    },
    // Status, Last active…
    rowActionsColumn<Member>(rowMenu),
  ];

  const table = useDataTable(() => ({
    data: history.rows,
    columns,
    pageSize: 8,
    getRowId: (m) => m.id,
    // Start with a few rows selected (or none: leave this out).
    initialState: { rowSelection: { '2': true, '3': true, '5': true } },
  }));
</script>

{#snippet role(member: Member)}
  <Badge variant="ghost" color={ROLE_COLOR[member.role]}>{member.role}</Badge>
{/snippet}

{#snippet rowMenu(row)}
  <MenuItem index={0} label="Make admin" onSelect={() => makeAdmin([row.original.id])} />
  <MenuItem index={1} label="Remove" destructive onSelect={() => remove([row.original.id])} />
{/snippet}

<div class="flex flex-col gap-2">
  <!-- The title, then the tools at the right end, on one row. -->
  <div class="mb-1 flex flex-wrap items-center gap-1">
    <DataTableTitle {table}>Team</DataTableTitle>
    <span class="ml-auto"></span>
    <TooltipGroup>
      <DataTableFilters {table} />
      <DataTableViewOptions {table} />
      <DataTableSearch {table} column="name" placeholder="Search people…" />
    </TooltipGroup>
  </div>
  <!-- Added filters, on their own row above the table. -->
  <DataTableFilterChips {table} />
  <DataTable {table} onUndo={history.undo} onRedo={history.redo} />
  <DataTablePagination {table} pageSizes={[]} />
</div>
<DataTableSelectionBar
  {table}
  actions={(rows) => [
    { value: 'admin', label: 'Make admins', onSelect: () => makeAdmin(rows.map((r) => r.original.id)) },
    { value: 'suspend', label: 'Suspend', onSelect: () => suspend(rows.map((r) => r.original.id)) },
    { value: 'remove', label: 'Remove from team', destructive: true, onSelect: () => remove(rows.map((r) => r.original.id)) },
  ]}
/>`;

export const tasksCode = `<script lang="ts">
  import {
    useDataTable, DataTable, selectColumn, useUndoableRows, renderSnippet, type ColumnDef,
  } from '$lib/components/ui/data-table';
  import { Badge } from '$lib/components/ui/badge';

  const columns: ColumnDef<Task>[] = [
    selectColumn<Task>(),
    { accessorKey: 'title', header: 'Task', meta: { editor: 'text' } },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => renderSnippet(status, row.original),
      // The badge stays the trigger; the menu shows each option's dot.
      meta: { editor: { type: 'select', options: [{ value: 'Todo', color: 'gray' }, { value: 'Done', color: 'green' }] } },
    },
    { accessorKey: 'estimate', header: 'Points', meta: { editor: { type: 'number', options: [1, 2, 3, 5, 8, 13] } } },
    { accessorKey: 'due', header: 'Due', meta: { editor: 'date' } },
    { accessorKey: 'labels', header: 'Labels', meta: { editor: { type: 'tags', options: ['Bug', 'Docs'], creatable: true } } },
    { accessorKey: 'link', header: 'Spec', meta: { lines: 1, editor: { type: 'text', link: true } } },
  ];

  // Each edit is a step: ⌘Z / ⇧⌘Z in the table take it back and redo it.
  const history = useUndoableRows(initialTasks, { getId: (t) => t.id });
  const table = useDataTable(() => ({ data: history.rows, columns, getRowId: (t) => t.id }));
</script>

{#snippet status(task: Task)}
  <Badge variant="ghost" color={STATUS_COLOR[task.status]}>{task.status}</Badge>
{/snippet}

<!-- Each change as it's made: write it back, and the table shows it.
     The third argument merges a burst of typing in one cell into one step. -->
<DataTable
  {table}
  onCellEdit={({ row, columnId, value }) =>
    history.apply(
      'Edited a task',
      (old) => old.map((t) => (t.id === row.original.id ? { ...t, [columnId]: value } : t)),
      \`\${row.original.id}:\${columnId}\`,
    )}
  onUndo={history.undo}
  onRedo={history.redo}
/>`;

export const filesCode = `<script lang="ts">
  import {
    useDataTable, DataTable, DataTableColumnHeader, DataTableSearch, selectColumn,
    renderComponent, type ColumnDef,
  } from '$lib/components/ui/data-table';

  // A folder's size is the sum of what it holds.
  const totalSize = (row: FileRow): number =>
    row.children ? row.children.reduce((sum, child) => sum + totalSize(child), 0) : row.size;

  const columns: ColumnDef<FileRow>[] = [
    selectColumn<FileRow>(),
    { accessorKey: 'name', header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Name' }) },
    { accessorKey: 'kind', header: 'Kind' },
    { id: 'size', accessorFn: totalSize, header: 'Size', cell: ({ getValue }) => formatSize(getValue<number>()) },
    { accessorKey: 'modified', header: 'Modified' },
  ];

  const table = useDataTable(() => ({
    data: files,
    columns,
    getRowId: (f) => f.id,
    // The first column gets a chevron and an indent per level.
    getSubRows: (f) => f.children,
    initialState: { expanded: { brand: true, 'brand/type': true } },
  }));
</script>

<div class="flex justify-end">
  <DataTableSearch {table} column="name" placeholder="Search files…" />
</div>
<DataTable {table} />`;

export const changelogCode = `<script lang="ts">
  import { useDataTable, DataTable, renderSnippet, type ColumnDef } from '$lib/components/ui/data-table';
  import { Badge } from '$lib/components/ui/badge';

  const columns: ColumnDef<Entry>[] = [
    { accessorKey: 'kind', header: 'Kind', cell: ({ row }) => renderSnippet(kind, row.original) },
    { accessorKey: 'title', header: 'Title' },
    // "wrap" runs the text onto as many lines as it needs; with it, cells
    // align to the top (cellAlign="auto").
    { accessorKey: 'summary', header: 'Summary', meta: { lines: 'wrap', className: 'w-full' } },
    { accessorKey: 'date', header: 'Date' },
  ];

  const table = useDataTable(() => ({ data: entries, columns }));
</script>

{#snippet kind(entry: Entry)}
  <Badge variant="ghost" color={KIND_COLOR[entry.kind]}>{entry.kind}</Badge>
{/snippet}

<DataTable {table} />`;

export const viewsCode = `<script lang="ts">
  import {
    useDataTable, DataTable, DataTableFilters, DataTableFilterChips, type TableState,
  } from '$lib/components/ui/data-table';
  import { Tabs, TabsItem } from '$lib/components/ui/tabs';

  // A view is the table's state, named: filters, sort, visible columns.
  // Keep views wherever your app keeps settings (the URL, localStorage, your
  // database); the table only reads and sets them.
  type View = { name: string; state: Pick<TableState, 'columnFilters' | 'sorting' | 'columnVisibility' | 'globalFilter'> };

  let views = $state<View[]>([]);
  let current = $state(0);
  const table = useDataTable(() => ({ data, columns }));

  const saveView = (name: string) => {
    const { columnFilters, sorting, columnVisibility, globalFilter } = table.getState();
    views = [...views, { name, state: { columnFilters, sorting, columnVisibility, globalFilter } }];
  };

  const openView = (view: View) =>
    table.setState((old) => ({ ...old, ...view.state, pagination: { ...old.pagination, pageIndex: 0 } }));
</script>

{#if views.length > 1}
  <Tabs selectedIndex={current} onSelect={(i) => { current = i; openView(views[i]); }}>
    {#each views as view, i (view.name)}
      <TabsItem index={i} label={view.name} />
    {/each}
  </Tabs>
{/if}
<DataTableFilters {table} />
<DataTableFilterChips {table} />
<DataTable {table} />`;

export const frozenCode = `<script lang="ts">
  import {
    useDataTable, DataTable, DataTableTitle, selectColumn, rowActionsColumn, type ColumnDef,
  } from '$lib/components/ui/data-table';
  import { MenuItem } from '$lib/components/ui/menu-item';

  const columns: ColumnDef<Account>[] = [
    selectColumn<Account>(),
    { accessorKey: 'company', header: 'Company' },
    // Contact, Email, Plan, Seats, MRR, Renews, Country, Owner…
    rowActionsColumn<Account>(rowMenu),
  ];

  // Out of the box: the boxes and the first data column stay on the left,
  // the row menus on the right, once the table scrolls sideways.
  const table = useDataTable(() => ({ data: accounts, columns }));

  // Or choose them (ids, in order), or turn pinning off:
  // useDataTable(() => ({ data, columns, initialState: { columnPinning: { left: ['select', 'company', 'contact'], right: [] } } }))
  // useDataTable(() => ({ data, columns, enableColumnPinning: false }))
</script>

{#snippet rowMenu(row)}
  <MenuItem index={0} label="Copy email" onSelect={() => copy(row.original.email)} />
{/snippet}

<DataTableTitle {table}>Accounts</DataTableTitle>
<DataTable {table} resizeColumns />`;

export const filtersCode = `<script lang="ts">
  import {
    useDataTable, DataTable, DataTableTitle, DataTableFilters, DataTableFilterChips, type ColumnDef,
  } from '$lib/components/ui/data-table';

  const columns: ColumnDef<Invoice>[] = [
    { accessorKey: 'id', header: 'Invoice', meta: { filter: false } }, // not filterable
    { accessorKey: 'customer', header: 'Customer', meta: { filter: 'text' } },
    // A few values, each with its badge's dot.
    { accessorKey: 'status', header: 'Status', meta: { filter: { type: 'options', options: [{ value: 'Open', color: 'blue' }, { value: 'Overdue', color: 'red' }] } } },
    { accessorKey: 'amount', header: 'Amount', meta: { filter: 'number' } },
    { accessorKey: 'due', header: 'Due', meta: { filter: 'date' } },
  ];

  const table = useDataTable(() => ({
    data: invoices,
    columns,
    // Filters are TanStack's columnFilters: start with some, or read them back.
    initialState: {
      columnFilters: [
        { id: 'status', value: { kind: 'options', values: ['Open', 'Overdue'] } },
        { id: 'amount', value: { kind: 'number', min: 500 } },
      ],
    },
  }));
</script>

<div class="flex items-center">
  <DataTableTitle {table}>Invoices</DataTableTitle>
  <!-- The button lists the columns that can filter. -->
  <DataTableFilters {table} class="ml-auto" />
</div>
<!-- The filters set, as chips on their own row. -->
<DataTableFilterChips {table} />
<DataTable {table} empty={{ title: 'No invoices match' }} />`;

export const columnsCode = `<script lang="ts">
  import {
    useDataTable, DataTable, DataTableTitle, DataTableViewOptions,
  } from '$lib/components/ui/data-table';

  const table = useDataTable(() => ({
    data: members,
    columns,
    // Both are TanStack state (columnOrder, columnSizing): start from a saved
    // layout, or read it back to save one. A saved columnSizing lists every column.
    initialState: { columnOrder: ['name', 'status', 'email', 'role', 'lastActive'] },
  }));
</script>

<div class="flex items-center">
  <DataTableTitle {table}>Members</DataTableTitle>
  <!-- The Columns menu hides and shows columns, and reorders them too. -->
  <DataTableViewOptions {table} class="ml-auto" />
</div>
<!-- Drag a column's right edge to resize it; drag a header to move it. -->
<DataTable {table} resizeColumns reorderColumns />`;

export const reorderCode = `<script lang="ts">
  import {
    useDataTable, DataTable, rowHandleColumn, selectColumn, moveRows, type ColumnDef,
  } from '$lib/components/ui/data-table';

  const columns: ColumnDef<Step>[] = [
    rowHandleColumn<Step>(), // the grip, before the boxes
    selectColumn<Step>(),
    { accessorKey: 'step', header: 'Step' },
    { accessorKey: 'owner', header: 'Owner' },
    { accessorKey: 'when', header: 'When' },
  ];

  let rows = $state.raw(steps);
  const table = useDataTable(() => ({ data: rows, columns, getRowId: (s) => s.id }));
</script>

<!-- The table reports the move; moveRows writes it to your data. -->
<DataTable {table} onRowReorder={(move) => (rows = moveRows(rows, move))} />`;
