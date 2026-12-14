// Ported from mickadesign/fluid-functionalism app/docs/date-picker/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

// ---------------------------------------------------------------------------
// Code snippets
// ---------------------------------------------------------------------------

export const singleCode = `<script lang="ts">
  import { DatePicker } from '$lib/components/ui/date-picker';

  let date = $state<Date | undefined>();
</script>

<DatePicker bind:value={date} />`;

export const rangeCode = `<script lang="ts">
  import { DatePicker, type DateRange } from '$lib/components/ui/date-picker';

  let range = $state<DateRange | undefined>();
</script>

<DatePicker
  mode="range"
  bind:value={range}
  presets={[
    { label: 'Next 7 days', range: { from: today, to: in6Days } },
    { label: 'Next 30 days', range: { from: today, to: in29Days } },
  ]}
/>`;

export const eventCode = `<script lang="ts">
  import { DatePicker, type TimeRange } from '$lib/components/ui/date-picker';

  let date = $state<Date | undefined>(new Date());
  let time = $state<TimeRange | null>({ start: '11:00', end: '12:45' });
</script>

<DatePicker variant="ghost" bind:value={date} bind:timeRange={time} />`;

export const timeCode = `<script lang="ts">
  import { DatePicker } from '$lib/components/ui/date-picker';

  let time = $state<string | null>(null);
</script>

<DatePicker bind:value={date} bind:time step={30} />`;

export const bookingCode = `<script lang="ts">
  import { DatePicker, type DateRange } from '$lib/components/ui/date-picker';

  let stay = $state<DateRange | undefined>();
</script>

<DatePicker
  mode="range"
  bind:value={stay}
  placeholder="Check in → check out"
  calendarProps={{ booked, disabled: { before: new Date() } }}
/>`;
