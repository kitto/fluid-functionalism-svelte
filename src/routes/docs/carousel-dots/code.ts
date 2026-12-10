// Ported from mickadesign/fluid-functionalism app/docs/carousel-dots/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const staticCode = `<script lang="ts">
  import { CarouselDots } from '$lib/components/ui/carousel-dots';

  let slide = $state(0);
</script>

<CarouselDots count={4} value={slide} onValueChange={(i) => (slide = i)} />`;

export const autoplayCode = `<script lang="ts">
  import { CarouselDots } from '$lib/components/ui/carousel-dots';

  let slide = $state(0);
  let hovering = $state(false);
</script>

<div onmouseenter={() => (hovering = true)} onmouseleave={() => (hovering = false)}>
  <Slide index={slide} />
</div>
<CarouselDots
  count={4}
  value={slide}
  onValueChange={(i) => (slide = i)}
  autoplay={{ duration: 3000, paused: hovering }}
/>`;
