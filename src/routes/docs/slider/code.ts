// Ported from mickadesign/fluid-functionalism app/docs/slider/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

// ---------------------------------------------------------------------------
// Code snippets — compact step
// ---------------------------------------------------------------------------

export const basicCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';

  let value = $state(25);
</script>

<Slider size="compact" bind:value />`;

export const rangeCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';

  let range = $state<[number, number]>([25, 75]);
</script>

<Slider bind:value={range} />`;

export const stepsCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';

  let stepped = $state(50);
  let stepped10 = $state(50);
</script>

<Slider bind:value={stepped} step={25} showSteps />
<Slider bind:value={stepped10} step={10} showSteps />`;

export const nonUniformCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';

  const AMPERE_RATINGS = [0.1, 0.5, 0.7, 1.1, 1.3];
  let rating = $state(0.7);
</script>

<Slider
  bind:value={rating}
  steps={AMPERE_RATINGS}
  showSteps
  label="Rating"
  formatValue={(v) => \`\${v} A\`}
/>`;

export const valueDisplayCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';
</script>

<Slider bind:value valuePosition="left" label="Volume" />
<Slider bind:value valuePosition="right" label="Volume" />
<Slider bind:value valuePosition="tooltip" />`;

export const disabledCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';
</script>

<Slider size="compact" value={50} disabled />`;

export const formatCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';
</script>

<Slider
  size="compact"
  bind:value
  formatValue={(v) => \`\${v}%\`}
  label="Opacity"
/>`;

// ---------------------------------------------------------------------------
// Code snippets — default step
// ---------------------------------------------------------------------------

export const comfortableBasicCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';

  let roundness = $state(2);
</script>

<Slider
  label="Roundness"
  bind:value={roundness}
  min={0}
  max={4}
/>`;

export const comfortableScrubberCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';

  let volume = $state(50);
</script>

<Slider
  variant="scrubber"
  label="Volume"
  bind:value={volume}
  min={0}
  max={100}
  formatValue={(v) => \`\${v}%\`}
/>`;

export const comfortableFormatCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';

  const qualityLabels = ['Off', 'Low', 'Medium', 'High', 'Ultra'];
  let quality = $state(2);
</script>

<Slider
  label="Quality"
  bind:value={quality}
  min={0}
  max={4}
  formatValue={(v) => qualityLabels[v]}
/>`;

export const comfortableDisabledCode = `<script lang="ts">
  import { Slider } from '$lib/components/ui/slider';
</script>

<Slider
  label="Roundness"
  value={2}
  min={0}
  max={4}
  disabled
/>`;
