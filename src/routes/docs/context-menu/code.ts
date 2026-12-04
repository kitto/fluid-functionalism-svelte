// Ported from mickadesign/fluid-functionalism app/docs/context-menu/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import {
    ContextMenu,
    ContextMenuTrigger,
    ContextMenuContent,
  } from '$lib/components/ui/context-menu';
  import {
    DropdownSeparator,
    DropdownSub,
    DropdownSubTrigger,
    DropdownSubContent,
  } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { ArrowLeft, ArrowRight, RotateCw, Share, Link, Mail } from '@lucide/svelte';
</script>

<ContextMenu>
  <ContextMenuTrigger class="grid h-40 place-items-center rounded-lg border border-dashed">
    Right-click here
  </ContextMenuTrigger>
  <ContextMenuContent class="w-56">
    <MenuItem index={0} icon={ArrowLeft} label="Back" onSelect={back} />
    <MenuItem index={1} icon={ArrowRight} label="Forward" disabled />
    <MenuItem index={2} icon={RotateCw} label="Reload" onSelect={reload} />
    <DropdownSeparator />
    <DropdownSub>
      <DropdownSubTrigger index={3} icon={Share} label="Share" />
      <DropdownSubContent>
        <MenuItem index={0} icon={Link} label="Copy link" onSelect={copyLink} />
        <MenuItem index={1} icon={Mail} label="Email" onSelect={email} />
      </DropdownSubContent>
    </DropdownSub>
  </ContextMenuContent>
</ContextMenu>`;

export const filterCode = `<script lang="ts">
  import {
    ContextMenu,
    ContextMenuTrigger,
    ContextMenuContent,
  } from '$lib/components/ui/context-menu';
  import { MenuItem } from '$lib/components/ui/menu-item';
  import { Copy, Pencil, Trash2 } from '@lucide/svelte';

  let file = $state<string | null>(null);
  let open = $state(false);
</script>

<ContextMenu onOpenChange={(next) => (open = next)}>
  <!-- Only the rows open the menu; the gaps keep the browser's. -->
  <ContextMenuTrigger
    filter={(target) => !!target.closest('[data-file]')}
    oncontextmenu={(e) => {
      const row = (e.target as Element).closest<HTMLElement>('[data-file]');
      file = row?.dataset.file ?? null;
    }}
  >
    {#each FILES as name (name)}
      <!-- The row stays lit while its menu is open. -->
      <div
        data-file={name}
        data-menu-open={open && file === name ? '' : undefined}
        tabindex="0"
        class="hover:bg-hover data-[menu-open]:bg-hover"
      >
        {name}
      </div>
    {/each}
  </ContextMenuTrigger>
  <ContextMenuContent class="w-48">
    <MenuItem index={0} icon={Pencil} label={\`Rename \${file}\`} onSelect={rename} />
    <MenuItem index={1} icon={Copy} label="Duplicate" onSelect={duplicate} />
    <MenuItem index={2} icon={Trash2} label="Delete" onSelect={remove} />
  </ContextMenuContent>
</ContextMenu>`;
