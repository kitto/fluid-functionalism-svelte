<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7 (Weekdays) -->
<script lang="ts">
	// DayPicker's own weekday row never renders. Stacked months show one row,
	// pinned above both grids; sliding sideways (1 month or 2), each month's row
	// travels in its panel instead, from the first paint.
	import type { WeekdaysProps } from '#lib/day-picker/index.js';

	let _props: WeekdaysProps = $props();
</script>
