<!-- Ported from mickadesign/fluid-functionalism tests/calendar.test.tsx @ 6c7bfa59 (Range) -->
<script lang="ts">
	import { Calendar, type DateRange } from '#lib/components/ui/calendar/index.js';

	let {
		initial,
		onChange,
		booked,
	}: {
		initial?: DateRange;
		onChange?: (r: DateRange | undefined) => void;
		booked?: Date[];
	} = $props();
	// svelte-ignore state_referenced_locally
	let range = $state.raw<DateRange | undefined>(initial);
</script>

<Calendar
	mode="range"
	month={new Date(2026, 10, 1)}
	selected={range}
	{booked}
	onSelect={(r) => {
		range = r;
		onChange?.(r);
	}}
/>
