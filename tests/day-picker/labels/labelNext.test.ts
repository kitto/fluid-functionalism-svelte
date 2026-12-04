// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelNext.test.ts @ v10.0.2
import { expect, test } from "vitest";
import { DateLib, type DayPickerLocale } from "../../../registry/default/lib/day-picker/classes/DateLib.js";
import { getLabels } from "../../../registry/default/lib/day-picker/helpers/getLabels.js";
import { enUS } from "../../../registry/default/lib/day-picker/locale/en-US.js";
import { it } from "../locale/it.js";

import { labelNext } from "../../../registry/default/lib/day-picker/labels/labelNext.js";

test("returns the default label when no locale translation is provided", () => {
  expect(labelNext(new Date())).toEqual("Go to the Next Month");
});

test("returns the translated label from the locale when available", () => {
  const labels = getLabels(undefined, new DateLib({ locale: it }).options);

  expect(labels.labelNext(new Date())).toEqual("Vai al mese successivo");
});

test("calls the locale label function when provided", () => {
  const locale: DayPickerLocale = {
    ...enUS,
    labels: {
      labelNext: (month) =>
        month
          ? `Next: ${month.toLocaleDateString("en-US", { month: "long" })}`
          : "Next",
    },
  };

  const labels = getLabels(undefined, new DateLib({ locale }).options);

  expect(labels.labelNext(new Date(2022, 5, 1))).toEqual("Next: June");
});
