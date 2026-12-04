// Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 6c7bfa59 (exports)
export { default as Calendar } from './calendar.svelte';
export {
	dayNumber,
	resolveDayMatchers,
	resolveWeekNumbering,
	WEEK_COL_RATIO,
	type CalendarProps,
	type CalendarSingleProps,
	type CalendarRangeProps,
	type CalendarOrientation,
	type CalendarDayDetail,
	type CalendarDayDetailContent,
} from './calendar.js';
export type { DateRange, Matcher } from '#lib/day-picker/index.js';
