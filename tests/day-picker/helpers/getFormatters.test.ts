// Ported from gpbl/react-day-picker packages/react-day-picker/src/helpers/getFormatters.test.ts @ v10.0.2
import { expect, test, vi } from "vitest";
import * as defaultFormatters from "../../../registry/default/lib/day-picker/formatters/index.js";

import { getFormatters } from "../../../registry/default/lib/day-picker/helpers/getFormatters.js";

const customFormattersMock = {
  formatCaption: vi.fn(() => "custom caption"),
  formatYearDropdown: vi.fn(() => "custom year"),
};

test("returns default formatters when custom formatters are not provided", () => {
  const formatters = getFormatters(undefined);
  // Vitest: a module namespace carries Symbol.toStringTag, which toEqual compares; jest ignores it.
  expect(formatters).toEqual({ ...defaultFormatters });
});

test("merges custom formatters with default formatters", () => {
  const formatters = getFormatters(customFormattersMock);
  expect(formatters).toEqual(expect.objectContaining(customFormattersMock));
});
