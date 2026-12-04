// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelNav.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { labelNav } from "../../../registry/default/lib/day-picker/labels/labelNav.js";

test("should return the label", () => {
  expect(labelNav()).toEqual("");
});
