// Ported from gpbl/react-day-picker packages/react-day-picker/src/formatters/formatWeekdayName.test.ts @ v10.0.2
import { describe, expect, test } from "vitest";
import { es } from "../locale/es.js";

import { formatWeekdayName } from "../../../registry/default/lib/day-picker/formatters/formatWeekdayName.js";

const date = new Date(2022, 10, 21);

test("should return the formatted weekday name", () => {
  expect(formatWeekdayName(date)).toEqual("Mo");
});

describe("when a locale is passed in", () => {
  test("should format using the locale", () => {
    expect(formatWeekdayName(date, { locale: es })).toEqual("lu");
  });
});
