// Ported from gpbl/react-day-picker packages/react-day-picker/src/formatters/formatDay.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { formatDay } from "../../../registry/default/lib/day-picker/formatters/formatDay.js";

const date = new Date(2022, 10, 21);

test("should return the formatted day", () => {
  expect(formatDay(date)).toEqual("21");
});
