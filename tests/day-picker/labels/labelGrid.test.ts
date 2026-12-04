// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelGrid.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { ja } from "../locale/ja.js";

import { labelGrid } from "../../../registry/default/lib/day-picker/labels/labelGrid.js";

const day = new Date(2022, 10, 21);

test("return the label", () => {
  expect(labelGrid(day)).toEqual("November 2022");
});

test("returns year-first labels when required", () => {
  expect(labelGrid(day, { locale: ja })).toEqual("2022年11月");
});
