// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelWeekNumberHeader.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { labelWeekNumberHeader } from "../../../registry/default/lib/day-picker/labels/labelWeekNumberHeader.js";

test("should return the label", () => {
  expect(labelWeekNumberHeader()).toEqual("Week Number");
});
