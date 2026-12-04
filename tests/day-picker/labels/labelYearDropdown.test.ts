// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelYearDropdown.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { labelYearDropdown } from "../../../registry/default/lib/day-picker/labels/labelYearDropdown.js";

test("should return the label", () => {
  expect(labelYearDropdown()).toEqual("Choose the Year");
});
