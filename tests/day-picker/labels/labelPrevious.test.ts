// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelPrevious.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { labelPrevious } from "../../../registry/default/lib/day-picker/labels/labelPrevious.js";

test("should return the label", () => {
  expect(labelPrevious(new Date())).toEqual("Go to the Previous Month");
});
