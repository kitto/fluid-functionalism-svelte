// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelGridcell.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { labelGridcell } from "../../../registry/default/lib/day-picker/labels/labelGridcell.js";

const day = new Date(2022, 10, 21);

test("return the label", () => {
  expect(labelGridcell(day)).toEqual("Monday, November 21st, 2022");
});
