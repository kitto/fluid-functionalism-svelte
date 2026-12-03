// Ported from mickadesign/fluid-functionalism app/docs/dialog/page.tsx @ 6c7bfa59 (the code samples)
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
