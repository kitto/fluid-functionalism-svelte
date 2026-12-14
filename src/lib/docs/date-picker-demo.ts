// Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/date-picker.tsx @ d26eb157 (demoPresets)
// Svelte: the playground itself is not ported yet; the doc page's range demo uses these.
import type { DatePickerPreset } from '#lib/components/ui/date-picker/index.js';
import { demoToday } from '../demo-today.js';

function addDays(date: Date, days: number) {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function demoPresets(today = demoToday()): DatePickerPreset[] {
	return [
		{ label: 'Next 7 days', range: { from: today, to: addDays(today, 6) } },
		{ label: 'Next 14 days', range: { from: today, to: addDays(today, 13) } },
		{ label: 'Next 30 days', range: { from: today, to: addDays(today, 29) } },
		{
			label: 'This weekend',
			range: {
				from: addDays(today, (6 - today.getDay() + 7) % 7),
				to: addDays(today, ((6 - today.getDay() + 7) % 7) + 1),
			},
		},
	];
}
