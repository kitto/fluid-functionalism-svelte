// Ported from gpbl/react-day-picker packages/react-day-picker/src/formatters/formatWeekNumber.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { DateLib } from "../../../registry/default/lib/day-picker/classes/index.js";

import { formatWeekNumber } from "../../../registry/default/lib/day-picker/formatters/formatWeekNumber.js";

test("should return the formatted week number", () => {
  expect(formatWeekNumber(10)).toEqual("10");
});

test("should return the formatted week number with leading zero", () => {
  expect(formatWeekNumber(1)).toEqual("01");
});

test("should format with the provided numeral system", () => {
  const dateLib = new DateLib({ numerals: "arab" });
  expect(formatWeekNumber(1, dateLib)).toEqual("٠١");
});
