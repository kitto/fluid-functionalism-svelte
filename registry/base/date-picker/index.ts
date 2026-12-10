// Ported from mickadesign/fluid-functionalism registry/base/date-picker.tsx @ d26eb157 (exports)
export { default as DatePicker } from './date-picker.svelte';
export {
	formatDateLabel,
	formatRangeLabel,
	formatDuration,
	formatTime,
	parseTime,
	shiftEnd,
	buildSlots,
} from '#lib/components/ui/date-picker-core/index.js';
export type {
	DatePickerProps,
	DatePickerSingleProps,
	DatePickerRangeProps,
	DatePickerPreset,
	TimeRange,
	DateRange,
} from '#lib/components/ui/date-picker-core/index.js';
