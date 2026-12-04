// Ported from mickadesign/fluid-functionalism app/docs/card/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

// Every example composes the same four feature cards a different way.
export const basicCode = `<script lang="ts">
  import {
    Card, CardGroup, CardHeader, CardMedia,
    CardTitle, CardDescription, CardFooter, CardButton,
  } from '$lib/components/ui/card';
</script>

<!-- Borderless inline list: icon + a ghost action, divided by hairlines. -->
<div class="w-full max-w-[520px]">
  <CardGroup orientation="inline">
    <Card onclick={() => open(item)}>
      <CardMedia icon={Circle} />
      <CardHeader>
        <CardTitle>Fluid motion</CardTitle>
        <CardDescription>Spring-tuned transitions across three tiers</CardDescription>
      </CardHeader>
      <CardFooter>
        <CardButton>Connect</CardButton>
      </CardFooter>
    </Card>
    <!-- …three more -->
  </CardGroup>
</div>`;

export const gridCode = `<!-- Two-column grid of image tiles — columns > 1 turns on 2-D
     fluid hover: the highlight springs from card to card across rows AND columns. -->
<div class="w-full max-w-[560px]">
  <CardGroup columns={2} border="outlined" separated>
    <Card onclick={() => open(item)}>
      <CardImage src={banner} />
      <CardHeader>
        <CardTitle>Fluid motion</CardTitle>
        <CardDescription>Spring-tuned transitions…</CardDescription>
      </CardHeader>
      <CardFooter>
        <CardButton variant="primary">Get started</CardButton>
        <CardButton variant="secondary">Learn more</CardButton>
      </CardFooter>
    </Card>
    <!-- …three more -->
  </CardGroup>
</div>`;

export const outlinedCode = `<!-- One shared outlined frame, rows split by dividers: logo + primary. -->
<div class="w-full max-w-[520px]">
  <CardGroup orientation="inline" border="outlined">
    <Card onclick={() => open(item)}>
      <CardMedia logo={logo} />
      <CardHeader>
        <CardTitle>Fluid motion</CardTitle>
        <CardDescription>Spring-tuned transitions across three tiers</CardDescription>
      </CardHeader>
      <CardFooter>
        <CardButton variant="primary">Get started</CardButton>
      </CardFooter>
    </Card>
    <!-- CardMedia also accepts a [logoA, logoB] tuple for a connected pair -->
  </CardGroup>
</div>`;

export const separatedCode = `<!-- Separated inline tiles with a full-height image; the action
     row drops below the text (primary, secondary, ghost). The image
     prop lays the card out in server-rendered HTML too; a CardImage
     child works the same once the page hydrates. -->
<div class="w-full max-w-[560px]">
  <CardGroup orientation="inline" separated>
    <Card onclick={() => open(item)} image={{ src: banner }}>
      <CardHeader>
        <CardTitle>Fluid motion</CardTitle>
        <CardDescription>Spring-tuned transitions…</CardDescription>
      </CardHeader>
      <CardFooter>
        <CardButton variant="primary">Get started</CardButton>
        <CardButton variant="secondary">Learn more</CardButton>
        <CardButton>Connect</CardButton>
      </CardFooter>
    </Card>
    <!-- …three more -->
  </CardGroup>
</div>`;

export const promoCode = `<!-- The composition is tuned to a narrow 300px column. -->
<div class="w-full max-w-[300px]">
  <Card dismissible onDismiss={() => {}}
    class="border border-border/60 overflow-hidden rounded-xl">
    <CardImage src={banner} />
    <CardHeader>
      <CardTitle>Meet the new Card component</CardTitle>
    </CardHeader>
    <CardContent class="flex flex-col gap-3">
      <CardFeature icon={Paintbrush} title="Always pixel-perfect"
        description="Token-driven, crisp in light and dark at any radius" />
      <CardFeature icon={SquareLibrary} title="Stacked, inline, or grid"
        description="One compositional API, borderless by default" />
    </CardContent>
    <CardFooter>
      <CardButton variant="primary">Get started</CardButton>
      <CardButton variant="ghost">Learn more</CardButton>
    </CardFooter>
  </Card>
</div>`;

export const selectedCode = `<!-- Clickable selection — one active card carries the fill, its
     title bolds, and the group drops the dividers around it. -->
<script lang="ts">
  let selected = $state(1);
</script>

<div class="w-full max-w-[520px]">
  <CardGroup orientation="inline">
    {#each features as f, i (f.title)}
      <Card
        label={f.title}
        selected={selected === i}
        onclick={() => (selected = i)}
      >
        <CardMedia icon={f.icon} />
        <CardHeader>
          <CardTitle>{f.title}</CardTitle>
          <CardDescription>{f.description}</CardDescription>
        </CardHeader>
      </Card>
    {/each}
  </CardGroup>
</div>`;
