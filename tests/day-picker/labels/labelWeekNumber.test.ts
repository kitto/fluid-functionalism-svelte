// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelWeekNumber.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { labelWeekNumber } from "../../../registry/default/lib/day-picker/labels/labelWeekNumber.js";

test("should return the label", () => {
  expect(labelWeekNumber(2)).toEqual("Week 2");
});
