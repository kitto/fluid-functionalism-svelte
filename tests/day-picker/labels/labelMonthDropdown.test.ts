// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelMonthDropdown.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { labelMonthDropdown } from "../../../registry/default/lib/day-picker/labels/labelMonthDropdown.js";

test("should return the label", () => {
  expect(labelMonthDropdown({})).toEqual("Choose the Month");
});
