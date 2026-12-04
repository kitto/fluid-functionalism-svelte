// Ported from gpbl/react-day-picker packages/react-day-picker/src/helpers/getPreviousMonth.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { defaultDateLib } from "../../../registry/default/lib/day-picker/classes/DateLib.js";

import { getPreviousMonth } from "../../../registry/default/lib/day-picker/helpers/getPreviousMonth.js";

test("should return undefined if navigation is disabled", () => {
  const firstDisplayedMonth = new Date(2022, 0, 1); // January 2022
  const calendarStartMonth = new Date(2022, 0, 1); // January 2022
  const props = {
    disableNavigation: true,
    pagedNavigation: false,
    numberOfMonths: 1,
  };

  const result = getPreviousMonth(
    firstDisplayedMonth,
    calendarStartMonth,
    props,
    defaultDateLib,
  );

  expect(result).toBeUndefined();
});

test("should return the previous month if startMonth is not provided", () => {
  const firstDisplayedMonth = new Date(2022, 1, 1); // February 2022
  const props = {
    disableNavigation: false,
    pagedNavigation: false,
    numberOfMonths: 1,
  };

  const result = getPreviousMonth(
    firstDisplayedMonth,
    undefined,
    props,
    defaultDateLib,
  );

  expect(result).toEqual(new Date(2022, 0, 1)); // January 2022
});

test("should return undefined if the previous month is before the startMonth", () => {
  const firstDisplayedMonth = new Date(2022, 0, 1); // January 2022
  const calendarStartMonth = new Date(2022, 0, 1); // January 2022
  const props = {
    disableNavigation: false,
    pagedNavigation: false,
    numberOfMonths: 1,
  };
  const result = getPreviousMonth(
    firstDisplayedMonth,
    calendarStartMonth,
    props,
    defaultDateLib,
  );
  expect(result).toBeUndefined();
});

test("should return the correct previous month when pagedNavigation is true", () => {
  const firstDisplayedMonth = new Date(2022, 2, 1); // March 2022
  const calendarStartMonth = new Date(2022, 0, 1); // January 2022
  const props = {
    disableNavigation: false,
    pagedNavigation: true,
    numberOfMonths: 2,
    startMonth: new Date(2022, 0, 1),
  };

  const result = getPreviousMonth(
    firstDisplayedMonth,
    calendarStartMonth,
    props,
    defaultDateLib,
  );

  expect(result).toEqual(new Date(2022, 0, 1)); // January 2022
});
