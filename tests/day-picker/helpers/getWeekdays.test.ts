// Ported from gpbl/react-day-picker packages/react-day-picker/src/helpers/getWeekdays.test.ts @ v10.0.2
import { describe, expect, test, beforeEach } from "vitest";
import "../date-matchers.js";
import { DateLib, defaultDateLib } from "../../../registry/default/lib/day-picker/classes/DateLib.js";
import { es } from "../locale/es.js";

import { getWeekdays } from "../../../registry/default/lib/day-picker/helpers/getWeekdays.js";

let result: Date[];

describe("when rendered without a locale", () => {
  beforeEach(() => {
    result = getWeekdays(defaultDateLib);
  });
  test("should return 7 days", () => {
    expect(result).toHaveLength(7);
  });
  test("should return Sunday as first day", () => {
    expect(result[0]).toBeSunday();
  });
});

describe.each<0 | 1 | 2 | 3 | 4 | 5 | 6>([
  0, 1, 2, 3, 4, 5, 6,
])("when week start on %s", (weekStartsOn) => {
  beforeEach(() => {
    result = getWeekdays(new DateLib({ locale: es, weekStartsOn }));
  });
  test("the first date should be weekStartsOn", () => {
    expect(result[0].getDay()).toBe(weekStartsOn);
  });
});

describe("when using ISO week", () => {
  beforeEach(() => {
    result = getWeekdays(
      new DateLib({ locale: es, weekStartsOn: 3 }),
      true,
      undefined,
    );
  });
  test("should return Monday as first day", () => {
    expect(result[0]).toBeMonday();
  });
});
