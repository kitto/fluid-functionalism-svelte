// Ported from mickadesign/fluid-functionalism app/docs/sidebar/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

import { SIDEBAR_MENU_POPUP } from '#lib/sidebar-menu-grid.js';

export const nestingCode = `<script lang="ts">
  let open = $state<string | null>('Agents');
</script>

<SidebarMenuItem>
  <!-- Level 1 — the row that owns the sub-tree. group/parent-row scopes the
       chevron reveal to this button (the <li> also wraps the sub-menu, so a
       child's hover must never light the parent's chevron), and the pinned
       gutter keeps the chevron from sliding on hover. -->
  <SidebarMenuButton
    icon={BrainIcon}
    class="group/parent-row"
    style="--row-gutter: var(--row-gutter-hover)"
    onclick={() => (open = open === 'Agents' ? null : 'Agents')}
    aria-expanded={open === 'Agents'}
    label="Agents"
  >
    <!-- the text goes in label when an element follows it -->
    <!-- one chevron-right glyph in an action-sized slot, sprung 90° to point
         down while open; at rest an open row hides it — hover/focus reveals -->
    <span class="ml-auto -mr-0.5 flex size-6 shrink-0 items-center justify-center">
      <span
        class="inline-flex"
        {@attach motion(() => ({
          animate: { rotate: open === 'Agents' ? 90 : 0 },
          transition: spring.fast,
        }))}
      >
        <ChevronRightIcon
          size={16}
          strokeWidth={1.5}
          class="text-muted-foreground transition-opacity duration-80 {open === 'Agents'
            ? 'opacity-0 group-hover/parent-row:opacity-100 group-focus-within/parent-row:opacity-100'
            : 'opacity-100'}"
        />
      </span>
    </span>
  </SidebarMenuButton>

  <!-- Level 2 — collapses on measured height, never an animated "auto" -->
  <SidebarMenuSub open={open === 'Agents'}>
    {#each agents as agent (agent.label)}
      <SidebarMenuSubItem>
        <SidebarMenuSubButton href="#" icon={agent.icon} isActive={agent.label === current}>
          {agent.label}
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    {/each}
  </SidebarMenuSub>
</SidebarMenuItem>`;

export const actionsCode = `<!-- The section label carries actions of its own; the rows it folds
     sit in SidebarGroupContent -->
<SidebarGroup collapsible>
  <SidebarGroupLabel>Threads</SidebarGroupLabel>
  <SidebarGroupActions>
    <SidebarGroupAction aria-label="New thread"><PlusIcon /></SidebarGroupAction>
    <SidebarGroupAction aria-label="Filter"><SlidersIcon /></SidebarGroupAction>
  </SidebarGroupActions>

  <SidebarGroupContent>
    <SidebarMenu>
      <!-- Status leads instead of an icon: active/unread fill the dot, idle
           rings it, and "unread" is announced to screen readers. The badge
           keeps the rightmost slot; the cluster reveals to its left and owns
           the row's gutter -->
      {#each threads as thread (thread.label)}
        <SidebarMenuItem>
          <SidebarMenuButton status={thread.status}>{thread.label}</SidebarMenuButton>
          <SidebarMenuBadge>{thread.badge}</SidebarMenuBadge>
          <SidebarMenuActions showOnHover>
            <Tooltip content="Branch thread" side="top">
              {#snippet children(props)}
                <SidebarMenuAction {...props} aria-label="Branch"><CornerIcon /></SidebarMenuAction>
              {/snippet}
            </Tooltip>
            <Tooltip content="Share thread" side="top">
              {#snippet children(props)}
                <SidebarMenuAction {...props} aria-label="Share"><LinkIcon /></SidebarMenuAction>
              {/snippet}
            </Tooltip>
            <!-- the overflow action opens a menu — no tooltip, like every other
                 dropdown trigger, and 240px wide like the header/footer menus
                 so all of the sidebar's popups read as one family -->
            <DropdownMenu>
              <DropdownTrigger>
                {#snippet render(props)}
                  <SidebarMenuAction {...props} aria-label="More options"><MoreIcon /></SidebarMenuAction>
                {/snippet}
              </DropdownTrigger>
              <DropdownContent class="min-w-[240px] w-[240px]" align="start" sideOffset={4}>
                <MenuItem index={0} icon={PencilIcon} label="Rename" onSelect={() => {}} />
                <MenuItem index={1} icon={XIcon} label="Delete" onSelect={() => {}} />
              </DropdownContent>
            </DropdownMenu>
          </SidebarMenuActions>
        </SidebarMenuItem>
      {/each}
    </SidebarMenu>
  </SidebarGroupContent>
</SidebarGroup>`;

export const settingsDialogCode = `<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { SettingsDialog } from '$lib/components/dialog-sidebar';

  let open = $state(false);
</script>

<Button variant="secondary" onclick={() => (open = true)}>Open settings</Button>
<SettingsDialog {open} onOpenChange={(next) => (open = next)} />

<!-- Inside the block — the same Sidebar, in a bounded frame: -->
<DialogContent size="xl" class="flex h-[min(640px,calc(100dvh-4rem))] overflow-hidden p-0">
  <SidebarProvider persist={false} shortcut={null} width="13rem" class="h-full min-h-0">
    <Sidebar collapsible="none" class="hidden h-full sm:flex bg-[rgb(var(--overlay)/0.03)]">
      <SidebarHeader class="px-4 pt-5 pb-2">
        <DialogTitle>Settings</DialogTitle>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenu focusRing={false}>
            {#each sections as s (s.id)}
              <SidebarMenuItem>
                <SidebarMenuButton icon={s.icon} isActive={s.id === section} onclick={() => (section = s.id)}>
                  {s.label}
                </SidebarMenuButton>
              </SidebarMenuItem>
            {/each}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
    <div class="flex min-w-0 flex-1 flex-col"><!-- header + ScrollArea panel --></div>
  </SidebarProvider>
</DialogContent>`;

export const alignmentCode = `<!-- One rhythm everywhere: 24px icon buttons, gap-1, inside the
     section's p-2 with pr-1.5 — so every trailing icon centre lands
     26px in from the sidebar's inner edge, 28px to the next column.
     Header buttons, row action clusters and footer buttons all share
     the same axes; the guides trace the measured centres. -->

<SidebarHeader>
  <div class="flex items-center gap-1 pr-1.5">
    <!-- -mr-1.5 puts the brand row's own chevron slot on the next 28px column -->
    <div class="min-w-0 flex-1 -mr-1.5"><!-- brand row --></div>
    <div class="flex items-center gap-1">
      <Button variant="ghost" size="icon-compact" class="size-6 shrink-0" />
      <Button variant="ghost" size="icon-compact" class="size-6 shrink-0" />
      <Button variant="ghost" size="icon-compact" class="size-6 shrink-0" />
    </div>
  </div>
</SidebarHeader>

<!-- the label row's own cluster sits on the same trailing columns -->
<SidebarGroup collapsible>
  <SidebarGroupLabel>Threads</SidebarGroupLabel>
  <SidebarGroupActions><!-- 3 SidebarGroupActions --></SidebarGroupActions>
</SidebarGroup>

<SidebarMenuItem>
  <!-- the badge holds the rightmost slot; the cluster reveals to its left -->
  <SidebarMenuButton {status}>{label}</SidebarMenuButton>
  <SidebarMenuBadge>{badge}</SidebarMenuBadge>
  <SidebarMenuActions showOnHover><!-- 3 actions --></SidebarMenuActions>
</SidebarMenuItem>

<SidebarFooter>
  <div class="flex items-center gap-1 pr-1.5">
    <div class="min-w-0 flex-1 -mr-1.5"><!-- user row --></div>
    <div class="flex items-center gap-1">
      <!-- icon buttons, as many as the row holds -->
    </div>
  </div>
</SidebarFooter>

<!-- The workspace and user menus hang off the same axes: SIDEBAR_MENU_POPUP
     (from the sidebar-menu-grid lib) sizes the popup to the trigger +10px,
     shifts it -ml-1 onto the row's edge, and grids the items so tiles and
     labels land on the rows' 16px/32px axes. Interpolated live, so this
     snippet can never drift from the shipped value:
     "${SIDEBAR_MENU_POPUP}" -->
<DropdownContent class={SIDEBAR_MENU_POPUP} align="start" sideOffset={4}>`;

export const noIconRailCode = `<!-- ❌ The icon rail. Collapsing to a strip of glyphs keeps the
     sidebar's cost without its value: every destination takes a
     hover, a beat, a tooltip — and section labels have no icon to
     shrink to, so the structure collapses to a divider. The nav
     becomes a quiz — which is why \`collapsible\` here is only
     "offcanvas" | "none". -->

<!-- ✅ Collapsed means gone. The canvas gets every pixel back, and
     peek="hover" floats the REAL sidebar — labels and all — the
     moment the cursor reaches the collapsed edge or the trigger. -->
<SidebarProvider peek="hover">
  <Sidebar variant="inset">…</Sidebar>
  <SidebarInset>
    <SidebarTrigger />
  </SidebarInset>
</SidebarProvider>`;
