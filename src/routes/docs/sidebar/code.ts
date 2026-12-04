// Ported from mickadesign/fluid-functionalism app/docs/sidebar/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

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
