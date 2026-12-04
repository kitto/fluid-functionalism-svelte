// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelWeekday.test.ts @ v10.0.2
import { describe, expect, test } from "vitest";
import { es } from "../locale/es.js";

import { labelWeekday } from "../../../registry/default/lib/day-picker/labels/labelWeekday.js";

const weekDay = new Date(2022, 10, 21);

test("should return the formatted weekday name", () => {
  expect(labelWeekday(weekDay)).toEqual("Monday");
});

describe("when a locale is passed in", () => {
  test("should format using the locale", () => {
    expect(labelWeekday(weekDay, { locale: es })).toEqual("lunes");
  });
});
