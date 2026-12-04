// Ported from gpbl/react-day-picker packages/react-day-picker/src/classes/CalendarDay.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { CalendarDay } from "../../../registry/default/lib/day-picker/classes/CalendarDay.js";

test("should set `displayMonth` to undefined when date and `displayMonth` are in the same month", () => {
  const date = new Date(2020, 0, 1);
  const displayMonth = new Date(2020, 0, 15);
  const day = new CalendarDay(date, displayMonth);
  expect(day.displayMonth).toEqual(displayMonth);
  expect(day.outside).toEqual(false);
});

test("should set `displayMonth` to the given `displayMonth` when date and `displayMonth` are not in the same month", () => {
  const date = new Date(2020, 0, 1);
  const displayMonth = new Date(2020, 1, 15);
  const day = new CalendarDay(date, displayMonth);
  expect(day.displayMonth).toEqual(displayMonth);
  expect(day.outside).toEqual(true);
});
