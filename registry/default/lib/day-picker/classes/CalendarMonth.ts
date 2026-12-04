// Ported from gpbl/react-day-picker packages/react-day-picker/src/classes/CalendarMonth.ts @ v10.0.2 (MIT, see index.ts)
import type { CalendarWeek } from "./CalendarWeek.js";

/**
 * Represents a month in a calendar year.
 *
 * A `CalendarMonth` contains the weeks within the month and the date of the
 * month.
 */
export class CalendarMonth {
  constructor(month: Date, weeks: CalendarWeek[]) {
    this.date = month;
    this.weeks = weeks;
  }

  /** The date representing the first day of the month. */
  date: Date;

  /** The weeks that belong to this month. */
  weeks: CalendarWeek[];
}
