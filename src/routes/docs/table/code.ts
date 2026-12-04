// Ported from mickadesign/fluid-functionalism app/docs/table/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import {
    Table, TableHeader, TableBody,
    TableRow, TableHead, TableCell,
  } from '$lib/components/ui/table';
</script>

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
</Table>`;

export const emptyCode = `<script lang="ts">
  import {
    Table, TableHeader, TableBody,
    TableRow, TableHead, TableEmpty,
  } from '$lib/components/ui/table';
  import { Button } from '$lib/components/ui/button';
</script>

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
</Table>`;
