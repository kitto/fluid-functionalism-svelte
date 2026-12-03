// Ported from mickadesign/fluid-functionalism app/docs/scrollbars/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples are Svelte, kept out of the page where Vite's dependency scan would read
// their imports.

export const PROBLEM_CODE = `<!-- ❌ Native overflow. On macOS the scrollbar is hidden until
     you happen to scroll, so the list looks like it just stops —
     and when it does show, it's the OS default. -->
<div class="h-56 w-64 overflow-y-auto border border-border">
  <div class="flex flex-col p-3">
    {#each releases as r (r)}
      <div class="px-3 py-2 text-body text-foreground whitespace-nowrap">{r}</div>
    {/each}
  </div>
</div>

<!-- ✅ ScrollArea. A scrollbar that stays discoverable on hover,
     plus a shadcn scroll-fade on the viewport so the edge dissolves
     when there's more below. -->
<ScrollArea viewportClassName="scroll-fade" class="h-56 w-64 border border-border">
  <div class="flex flex-col p-3">
    {#each releases as r (r)}
      <div class="px-3 py-2 text-body text-foreground whitespace-nowrap">{r}</div>
    {/each}
  </div>
</ScrollArea>`;

export const HORIZONTAL_CODE = `<script lang="ts">
  import { ScrollArea } from '$lib/components/ui/scroll-area';
</script>

<!-- scroll-fade-x fades the left/right edges instead. -->
<ScrollArea orientation="horizontal" viewportClassName="scroll-fade-x" class="w-full">
  <div class="flex gap-2 p-3 w-max">
    {#each months as month (month)}
      <div
        class="flex items-center justify-center h-20 w-28 shrink-0 border border-border text-body text-foreground"
      >
        {month}
      </div>
    {/each}
  </div>
</ScrollArea>`;

export const FADE_CODE = `/* app.css — vendored from shadcn's scroll-fade utility.
   A mask dissolves the content toward the edges with more to
   scroll; a scroll-driven animation (elided here — see the full
   utility in app.css) keeps the true start/end edge crisp. */
.scroll-fade {
  --scroll-fade-size: 48px;
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 var(--scroll-fade-size),
    #000 calc(100% - var(--scroll-fade-size)),
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 var(--scroll-fade-size),
    #000 calc(100% - var(--scroll-fade-size)),
    transparent 100%
  );
}

<!-- Apply it to any scroll container, or to a ScrollArea viewport. -->
<ScrollArea viewportClassName="scroll-fade" class="h-64 w-72 border border-border">
  <div class="flex flex-col p-3">
    {#each releases as r (r)}
      <div class="px-3 py-2 text-body text-foreground whitespace-nowrap">{r}</div>
    {/each}
  </div>
</ScrollArea>`;
