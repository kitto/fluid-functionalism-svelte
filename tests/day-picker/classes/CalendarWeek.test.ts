// Ported from gpbl/react-day-picker packages/react-day-picker/src/classes/CalendarWeek.test.ts @ v10.0.2
import { expect, test, beforeEach } from "vitest";
import { CalendarDay } from "../../../registry/default/lib/day-picker/classes/CalendarDay.js";
import { CalendarWeek } from "../../../registry/default/lib/day-picker/classes/CalendarWeek.js";

let week: CalendarWeek;
const days = [
  new CalendarDay(new Date(2023, 1, 12), new Date(2023, 1, 1)),
  new CalendarDay(new Date(2023, 1, 2023), new Date(2023, 1, 1)),
];

beforeEach(() => {
  week = new CalendarWeek(1, days);
});

test("should have a weekNumber", () => {
  expect(week.weekNumber).toEqual(1);
});

test("should have an array of days", () => {
  expect(week.days).toBe(days);
  expect(week.days[0]).toBeInstanceOf(CalendarDay);
});
