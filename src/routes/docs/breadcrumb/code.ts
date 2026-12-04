// Ported from mickadesign/fluid-functionalism app/docs/breadcrumb/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import {
    Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
    BreadcrumbPage,
  } from '$lib/components/ui/breadcrumb';
</script>

<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/">Home</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbLink href="/docs">Docs</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;

export const iconsCode = `<script lang="ts">
  import { Home, Folder, Globe, Palette, FileText } from '@lucide/svelte';
</script>

<!-- Text beside an icon goes in label, so it can truncate. -->
<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/" aria-label="Home">
        <Home />
      </BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbLink href="/projects" label="Projects">
        <Folder />
      </BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbLink href="/projects/website" label="Website">
        <Globe />
      </BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbLink href="/projects/website/design" label="Design">
        <Palette />
      </BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbPage label="Roadmap.md">
        <FileText />
      </BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;

export const longCode = `<!-- Links and buttons stop at 12rem (10rem compact): a long step truncates at
     that cap, and shows its full name on hover once it is cut. -->
<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/">Home</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbLink href="/reports/q3">
        Quarterly revenue by region and product line, 2026
      </BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbPage>Summary</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;

export const dropdownCode = `<script lang="ts">
  import {
    Breadcrumb, BreadcrumbButton, BreadcrumbItem, BreadcrumbLink,
    BreadcrumbList, BreadcrumbPage,
  } from '$lib/components/ui/breadcrumb';
  import {
    DropdownMenu, DropdownTrigger, DropdownContent,
  } from '$lib/components/ui/dropdown';
  import { MenuItem } from '$lib/components/ui/menu-item';

  const sections = ['Components', 'Systems', 'Blocks'];
  let section = $state(0);
</script>

<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/">Home</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <DropdownMenu>
        <DropdownTrigger openOnHover>
          {#snippet render(props)}
            <BreadcrumbButton {...props}>
              {sections[section]}
            </BreadcrumbButton>
          {/snippet}
        </DropdownTrigger>
        <DropdownContent checkedIndex={section}>
          {#each sections as label, i (label)}
            <MenuItem
              index={i}
              {label}
              checked={section === i}
              onSelect={() => (section = i)}
            />
          {/each}
        </DropdownContent>
      </DropdownMenu>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;

export const collapsedCode = `<script lang="ts">
  const hidden = ['Documentation', 'Building blocks', 'Navigation'];
</script>

<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/">Home</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <DropdownMenu>
        <DropdownTrigger openOnHover>
          {#snippet render(props)}
            <BreadcrumbButton {...props} aria-label="Show 3 hidden steps">
              <BreadcrumbEllipsis />
            </BreadcrumbButton>
          {/snippet}
        </DropdownTrigger>
        <DropdownContent>
          {#each hidden as label, i (label)}
            <MenuItem index={i} {label} />
          {/each}
        </DropdownContent>
      </DropdownMenu>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbLink href="/docs/components">Components</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;

export const clickCode = `<script lang="ts">
  // Every other menu on this page opens on hover (openOnHover). Leave it off
  // and a menu opens on click only, the Dropdown default. A click-only
  // ellipsis doesn't show what it hides until it's opened, so it gets a
  // tooltip counting the hidden steps, which steps aside while the menu is open.
  let open = $state(false);
  let section = $state(0);
</script>

<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/">Home</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <DropdownMenu {open} onOpenChange={(next) => (open = next)}>
        <Tooltip content="3 hidden steps" side="bottom" forceOpen={open ? false : undefined}>
          {#snippet children(tooltip)}
            <DropdownTrigger {...tooltip}>
              {#snippet render(props)}
                <BreadcrumbButton {...props} aria-label="Show 3 hidden steps">
                  <BreadcrumbEllipsis />
                </BreadcrumbButton>
              {/snippet}
            </DropdownTrigger>
          {/snippet}
        </Tooltip>
        <DropdownContent>…</DropdownContent>
      </DropdownMenu>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <DropdownMenu>
        <DropdownTrigger>
          {#snippet render(props)}
            <BreadcrumbButton {...props}>{sections[section]}</BreadcrumbButton>
          {/snippet}
        </DropdownTrigger>
        <DropdownContent checkedIndex={section}>…</DropdownContent>
      </DropdownMenu>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;

export const overflowCode = `<script lang="ts">
  import { useBreadcrumbCollapse } from '$lib/components/ui/breadcrumb';

  const steps = ['Home', 'Projects', 'Website', 'Design', 'Drafts'];
  // Hides middle steps, from the second on, while the trail is wider than its
  // container. The first step, the last link and the page always stay.
  const collapse = useBreadcrumbCollapse(() => ({ count: steps.length + 1 }));
  const shown = $derived(steps.filter((_, i) => i === 0 || i > collapse.hidden));
</script>

<Breadcrumb>
  <BreadcrumbList {@attach collapse.listRef}>
    {#each shown as label, i (label)}
      <BreadcrumbItem>
        <BreadcrumbLink href="#">{label}</BreadcrumbLink>
      </BreadcrumbItem>
      {#if i === 0 && collapse.hidden > 0}
        <BreadcrumbItem>
          <EllipsisMenu hidden={steps.slice(1, collapse.hidden + 1)} />
        </BreadcrumbItem>
      {/if}
    {/each}
    <BreadcrumbItem>
      <BreadcrumbPage>Roadmap.md</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;

export const expandCode = `<script lang="ts">
  const trail = ['Home', 'Documentation', 'Building blocks', 'Navigation', 'Components'];
  let expanded = $state(false);
  const shown = $derived(expanded ? trail : [trail[0], trail[trail.length - 1]]);
</script>

<Breadcrumb>
  <BreadcrumbList>
    {#each shown as label, i (label)}
      {#if !expanded && i === 1}
        <BreadcrumbItem>
          <BreadcrumbButton aria-label="Show full path" onclick={() => (expanded = true)}>
            <BreadcrumbEllipsis />
          </BreadcrumbButton>
        </BreadcrumbItem>
      {/if}
      <BreadcrumbItem>
        <BreadcrumbLink href="#" onclick={stay}>{label}</BreadcrumbLink>
      </BreadcrumbItem>
    {/each}
    <BreadcrumbItem>
      <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;

export const separatorCode = `<Breadcrumb separator="/">
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/">Home</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbLink href="/docs">Docs</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbItem>
      <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;

export const linkCode = `<!-- A SvelteKit link is a plain <a>, the default. render takes another tag,
     or a snippet that spreads the props it receives onto its own element. -->
<BreadcrumbLink href="/docs">Docs</BreadcrumbLink>

<BreadcrumbLink href="/docs">
  {#snippet render({ children, ...props })}
    <a {...props} data-sveltekit-preload-data="hover">{@render children?.()}</a>
  {/snippet}
  Docs
</BreadcrumbLink>`;
