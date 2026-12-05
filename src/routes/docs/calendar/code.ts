// Ported from mickadesign/fluid-functionalism app/docs/calendar/page.tsx @ 033f95e7 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

// ---------------------------------------------------------------------------
// Code snippets
// ---------------------------------------------------------------------------

export const singleCode = `<script lang="ts">
  import { Calendar } from '$lib/components/ui/calendar';

  let date = $state<Date | undefined>(new Date());
</script>

<Calendar bind:selected={date} />`;

export const rangeCode = `<script lang="ts">
  import { Calendar, type DateRange } from '$lib/components/ui/calendar';

  let range = $state<DateRange | undefined>();
</script>

<Calendar
  mode="range"
  numberOfMonths={2}
  orientation="horizontal"
  bind:selected={range}
/>`;

export const verticalCode = `<script lang="ts">
  import { Calendar, type DateRange } from '$lib/components/ui/calendar';

  let range = $state<DateRange | undefined>();
</script>

<Calendar
  mode="range"
  numberOfMonths={2}
  orientation="vertical"
  bind:selected={range}
/>`;

export const bookingCode = `<script lang="ts">
  import { Calendar, type DateRange } from '$lib/components/ui/calendar';

  const booked = [/* Date[] of taken nights */];
  let range = $state<DateRange | undefined>();
</script>

<Calendar
  mode="range"
  bind:selected={range}
  {booked}
  disabled={{ before: new Date() }}
/>`;

export const availableCode = `<script lang="ts">
  import { Calendar } from '$lib/components/ui/calendar';

  let date = $state<Date | undefined>();
</script>

<Calendar
  bind:selected={date}
  available={{ dayOfWeek: [1, 2, 3, 4, 5] }}
/>`;

export const sizeCode = `<script lang="ts">
  import { Calendar } from '$lib/components/ui/calendar';

  let date = $state<Date | undefined>(new Date());

  // Your nightly rate for a day: weeknights cheaper here.
  const rateFor = (day: Date) => ([0, 5, 6].includes(day.getDay()) ? 169 : 109);
</script>

<Calendar cellSize={56} bind:selected={date} dayDetail={(day) => \`$\${rateFor(day)}\`}>
  {#snippet dayDetailContent(price, day)}
    <!-- Good deals in green, the rest muted. -->
    <span class={rateFor(day) <= 119 ? 'text-[color:var(--success)]' : undefined}>{price}</span>
  {/snippet}
</Calendar>`;

export const weekNumbersCode = `<script lang="ts">
  import { Calendar } from '$lib/components/ui/calendar';

  let date = $state<Date | undefined>(new Date());
</script>

<Calendar showWeekNumber bind:selected={date} />`;
