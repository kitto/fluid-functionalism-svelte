// Ported from gpbl/react-day-picker packages/react-day-picker/src/locale/ja.ts @ v10.0.2 (test-only: the day-picker item ships en-US alone)
import { ja as dateFnsJa } from "date-fns/locale/ja";

import type { DateLibOptions, DayPickerLocale } from "../../../registry/default/lib/day-picker/classes/DateLib.js";
import { DateLib } from "../../../registry/default/lib/day-picker/classes/DateLib.js";
import type { Modifiers } from "../../../registry/default/lib/day-picker/types/index.js";

/** Japanese locale extended with DayPicker-specific translations. */
export const ja: DayPickerLocale = {
  ...dateFnsJa,
  labels: {
    labelDayButton: (
      date: Date,
      modifiers: Modifiers,
      options?: DateLibOptions,
      dateLib?: DateLib,
    ) => {
      const lib = dateLib ?? new DateLib(options);
      let label = lib.format(date, "PPPP");
      if (modifiers.today) label = `今日、${label}`;
      if (modifiers.selected) label = `${label}、選択済み`;
      return label;
    },
    labelMonthDropdown: "月を選択",
    labelNext: "次の月へ",
    labelPrevious: "前の月へ",
    labelWeekNumber: (weekNumber: number) => `第${weekNumber}週`,
    labelYearDropdown: "年を選択",
    labelGrid: (date: Date, options?: DateLibOptions, dateLib?: DateLib) =>
      (dateLib ?? new DateLib(options)).formatMonthYear(date),
    labelGridcell: (
      date: Date,
      modifiers?: Modifiers,
      options?: DateLibOptions,
      dateLib?: DateLib,
    ) => {
      const lib = dateLib ?? new DateLib(options);
      let label = lib.format(date, "PPPP");
      if (modifiers?.today) {
        label = `今日、${label}`;
      }
      return label;
    },
    labelNav: "ナビゲーションバー",
    labelWeekNumberHeader: "週番号",
    labelWeekday: (date: Date, options?: DateLibOptions, dateLib?: DateLib) =>
      (dateLib ?? new DateLib(options)).format(date, "cccc"),
  },
};
