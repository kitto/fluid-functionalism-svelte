// Ported from mickadesign/fluid-functionalism app/docs/dialog/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import {
    Dialog, DialogTrigger, DialogContent,
    DialogHeader, DialogFooter, DialogTitle,
    DialogDescription, DialogClose,
  } from '$lib/components/ui/dialog';
</script>

<Dialog>
  <DialogTrigger>
    {#snippet render(props)}<Button variant="tertiary" {...props}>Open dialog</Button>{/snippet}
  </DialogTrigger>
  <DialogContent size="sm">
    <DialogHeader>
      <DialogTitle>Create teamspace</DialogTitle>
      <DialogDescription>
        Add a new teamspace to organize your projects.
      </DialogDescription>
    </DialogHeader>
    <DialogFooter>
      <DialogClose>
        {#snippet render(props)}<Button variant="ghost" {...props}>Cancel</Button>{/snippet}
      </DialogClose>
      <Button>Create</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>`;

export const sizesCode = `<!-- sm 400 · lg 540 · xl 880; 1 notch narrower in compact regions -->
<Dialog>
  <DialogTrigger>
    {#snippet render(props)}<Button variant="secondary" {...props}>Small</Button>{/snippet}
  </DialogTrigger>
  <DialogContent size="sm">…</DialogContent>
</Dialog>

<Dialog>
  <DialogTrigger>
    {#snippet render(props)}<Button variant="secondary" {...props}>Large</Button>{/snippet}
  </DialogTrigger>
  <DialogContent size="lg">…</DialogContent>
</Dialog>

<Dialog>
  <DialogTrigger>
    {#snippet render(props)}<Button variant="secondary" {...props}>Extra large</Button>{/snippet}
  </DialogTrigger>
  <DialogContent size="xl">…</DialogContent>
</Dialog>`;

export const sidebarCode = `<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { SettingsDialog } from '$lib/components/dialog-sidebar';

  let open = $state(false);
</script>

<Button variant="secondary" onclick={() => (open = true)}>Open settings</Button>
<SettingsDialog {open} onOpenChange={(next) => (open = next)} />

<!-- The xl dialog drops its padding and takes a fixed height; the Sidebar
     runs the full left edge and the panel scrolls beside it. -->
<DialogContent size="xl" class="flex h-[min(640px,calc(100dvh-4rem))] overflow-hidden p-0">
  <SidebarProvider persist={false} shortcut={null} width="13rem" class="h-full min-h-0">
    <Sidebar collapsible="none" class="hidden h-full sm:flex bg-[rgb(var(--overlay)/0.03)]">
      <SidebarHeader class="px-4 pt-5 pb-2">
        <DialogTitle>Settings</DialogTitle>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenu focusRing={false}><!-- one SidebarMenuButton per section --></SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
    <div class="flex min-w-0 flex-1 flex-col">
      <!-- section header, then a ScrollArea with the section's controls -->
    </div>
  </SidebarProvider>
</DialogContent>`;
