<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (CalendarPreview) -->
<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { Calendar, type DateRange } from '#lib/components/ui/calendar/index.js';
	import { demoToday } from '#lib/demo-today.js';

	function addDays(date: Date, days: number) {
		return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
	}

	// A stay already picked across the month break, so the band shows from the
	// first frame; 2 months side by side once the tile is wide enough. Cells
	// shrink to 30px so a 6-week month fits the 300px row.
	// Svelte: upstream's useNarrowFrame.
	const narrowQuery = new MediaQuery('(max-width: 767px)', false);
	const narrow = $derived(narrowQuery.current);
	const today = demoToday();
	let range = $state<DateRange | undefined>({ from: addDays(today, 3), to: addDays(today, 8) });
</script>

<Calendar
	mode="range"
	numberOfMonths={narrow ? 1 : 2}
	orientation="horizontal"
	cellSize={30}
	bind:selected={range}
/>
