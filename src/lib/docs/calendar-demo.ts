// Ported from mickadesign/fluid-functionalism lib/docs/playgrounds/calendar.tsx @ d26eb157 (demoBookedDays)
// Ported from mickadesign/fluid-functionalism lib/preset/calendar-options.ts @ d26eb157 (CALENDAR_BOOKED_OFFSETS)
// Svelte: the playground itself is not ported yet; the doc page's booking demo uses these.
import { demoToday } from '../demo-today.js';

/** Booked nights, in days from today, so the demo always shows some. */
export const CALENDAR_BOOKED_OFFSETS = [4, 5, 6, 12, 19, 20] as const;

function addDays(date: Date, days: number) {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Booked nights a few days out, so the demo always shows some. */
export function demoBookedDays(today = demoToday()): Date[] {
	return CALENDAR_BOOKED_OFFSETS.map((n) => addDays(today, n));
}
