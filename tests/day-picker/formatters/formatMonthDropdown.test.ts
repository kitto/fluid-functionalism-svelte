// Ported from gpbl/react-day-picker packages/react-day-picker/src/formatters/formatMonthDropdown.test.ts @ v10.0.2
import { describe, expect, test } from "vitest";
import { DateLib } from "../../../registry/default/lib/day-picker/classes/DateLib.js";
import { es } from "../locale/es.js";

import { formatMonthDropdown } from "../../../registry/default/lib/day-picker/formatters/formatMonthDropdown.js";

const date = new Date(2022, 10, 21);

test("should return the formatted month dropdown label", () => {
  expect(formatMonthDropdown(date)).toEqual("November");
});

describe("when a locale is passed in", () => {
  test("should format using the locale", () => {
    expect(formatMonthDropdown(date, new DateLib({ locale: es }))).toEqual(
      "noviembre",
    );
  });
});
