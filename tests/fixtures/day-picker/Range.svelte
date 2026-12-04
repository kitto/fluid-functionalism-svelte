<!-- Ported from gpbl/react-day-picker examples/Range.tsx @ v10.0.2 -->
<script lang="ts">
	import { addDays, format } from 'date-fns';
	import { type DateRange, DayPicker } from '#lib/day-picker/index.js';

	const defaultMonth = new Date(2020, 5, 15);

	const defaultSelected: DateRange = {
		from: defaultMonth,
		to: addDays(defaultMonth, 4),
	};
	let range = $state.raw<DateRange | undefined>(defaultSelected);

	const footer = $derived.by(() => {
		let footer = `Please pick the first day.`;
		if (range?.from) {
			if (!range.to) {
				footer = format(range.from, 'PPP');
			} else if (range.to) {
				footer = `${format(range.from, 'PPP')}–${format(range.to, 'PPP')}`;
			}
		}
		return footer;
	});
</script>

<div>
	<DayPicker
		id="test"
		mode="range"
		{defaultMonth}
		selected={range}
		{footer}
		onSelect={(next: DateRange | undefined) => (range = next)}
	/>
	<button type="button" onclick={() => (range = undefined)}>Reset</button>
</div>
