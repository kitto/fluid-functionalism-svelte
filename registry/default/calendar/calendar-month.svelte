<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7 (Month) -->
<script lang="ts">
	import type { MonthProps } from '#lib/day-picker/index.js';
	import { cn } from '#lib/utils.js';
	import { setMonthContext, useCalendarContext } from './calendar.js';

	let {
		calendarMonth,
		displayIndex,
		class: className,
		style,
		children,
		...props
	}: MonthProps = $props();
	const cal = useCalendarContext();
	setMonthContext({
		get calendarMonth() {
			return calendarMonth;
		},
		get displayIndex() {
			return displayIndex;
		},
	});
</script>

<div
	data-slot="calendar-month"
	class={cn('flex flex-col', cal.fill && 'min-w-0 flex-1', className)}
	{style}
	{...props}
>
	{@render children?.()}
</div>
