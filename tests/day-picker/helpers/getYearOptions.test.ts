// Ported from gpbl/react-day-picker packages/react-day-picker/src/helpers/getYearOptions.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { defaultDateLib } from "../../../registry/default/lib/day-picker/classes/DateLib.js";

import { getFormatters } from "../../../registry/default/lib/day-picker/helpers/getFormatters.js";
import { getYearOptions } from "../../../registry/default/lib/day-picker/helpers/getYearOptions.js";

test("return undefined if navStart or navEnd are not set", () => {
  const formatters = getFormatters({
    formatYearDropdown: (date: Date) => `${date.getFullYear()}`,
  });
  const result1 = getYearOptions(
    undefined,
    new Date(2022, 11, 31),
    formatters,
    defaultDateLib,
  );
  const result2 = getYearOptions(
    new Date(2022, 0, 1),
    undefined,
    formatters,
    defaultDateLib,
  );

  expect(result1).toBeUndefined();
  expect(result2).toBeUndefined();
});

test("return correct dropdown options", () => {
  const startMonth = new Date(2022, 0, 1); // January 2022
  const endMonth = new Date(2024, 11, 31); // December 2024
  const formatters = getFormatters({
    formatYearDropdown: (date: Date) => `${date.getFullYear()}`,
  });

  const result = getYearOptions(
    startMonth,
    endMonth,
    formatters,
    defaultDateLib,
  );

  expect(result).toEqual([
    { value: 2022, label: "2022", disabled: false },
    { value: 2023, label: "2023", disabled: false },
    { value: 2024, label: "2024", disabled: false },
  ]);
});

test("return reversed dropdown options when reverse is true", () => {
  const startMonth = new Date(2022, 0, 1); // January 2022
  const endMonth = new Date(2024, 11, 31); // December 2024
  const formatters = getFormatters({
    formatYearDropdown: (date: Date) => `${date.getFullYear()}`,
  });

  const result = getYearOptions(
    startMonth,
    endMonth,
    formatters,
    defaultDateLib,
    true,
  );

  expect(result).toEqual([
    { value: 2024, label: "2024", disabled: false },
    { value: 2023, label: "2023", disabled: false },
    { value: 2022, label: "2022", disabled: false },
  ]);
});
