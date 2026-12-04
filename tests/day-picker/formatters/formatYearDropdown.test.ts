// Ported from gpbl/react-day-picker packages/react-day-picker/src/formatters/formatYearDropdown.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { defaultDateLib } from "../../../registry/default/lib/day-picker/classes/index.js";

import { formatYearDropdown } from "../../../registry/default/lib/day-picker/formatters/formatYearDropdown.js";

test("should return the formatted weekday name", () => {
  expect(formatYearDropdown(new Date(2022, 0), defaultDateLib)).toEqual("2022");
});
