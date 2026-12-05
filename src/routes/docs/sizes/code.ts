// Ported from mickadesign/fluid-functionalism app/docs/sizes/page.tsx @ 033f95e7 (TOOLBAR_CODE)
// Svelte: the sample is Svelte. It lives outside the page because Vite's dependency scan reads
// import lines out of a .svelte file's script as text, strings included.

export const TOOLBAR_CODE = `<!-- The same toolbar line at each step. One SizeProvider pins the
     row; every control inside follows. activeLabel collapses inactive
     tabs to their icon, saving room for the search field. -->
<script lang="ts">
  const sizeClasses = useSize(); // gap: icon-to-label and control-to-control, 8px / 4px
</script>

<SizeProvider size="compact">
  <div class={cn('flex items-center', sizeClasses.gap)}>
    <Tabs activeLabel selectedIndex={view} onSelect={(i) => (view = i)}>
      <TabsItem index={0} icon={Table2} label="Table" />
      <TabsItem index={1} icon={SquareKanban} label="Board" />
    </Tabs>
    <div class={cn('ml-auto flex items-center', sizeClasses.gap)}>
      <InputGroup class="w-28">
        <InputField index={0} label="Search" labelHidden icon={Search}
          placeholder="Search…" bind:value={query} />
      </InputGroup>
      <Select value={sort} onValueChange={(v) => (sort = v)}>…</Select>
      <Button variant="tertiary" size="icon-compact" aria-label="Filter">
        <ListFilter />
      </Button>
      <Button leadingIcon={Plus}>New</Button>
    </div>
  </div>
</SizeProvider>`;
