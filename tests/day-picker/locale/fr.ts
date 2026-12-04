// Ported from gpbl/react-day-picker packages/react-day-picker/src/locale/fr.ts @ v10.0.2 (test-only: the day-picker item ships en-US alone)
import { fr as dateFnsFr } from "date-fns/locale/fr";

import type { DateLibOptions, DayPickerLocale } from "../../../registry/default/lib/day-picker/classes/DateLib.js";
import { DateLib } from "../../../registry/default/lib/day-picker/classes/DateLib.js";
import type { Modifiers } from "../../../registry/default/lib/day-picker/types/index.js";

/** French locale extended with DayPicker-specific translations. */
export const fr: DayPickerLocale = {
  ...dateFnsFr,
  labels: {
    labelDayButton: (
      date: Date,
      modifiers: Modifiers,
      options?: DateLibOptions,
      dateLib?: DateLib,
    ) => {
      const lib = dateLib ?? new DateLib(options);
      let label = lib.format(date, "PPPP");
      if (modifiers.today) label = `Aujourd'hui, ${label}`;
      if (modifiers.selected) label = `${label}, sélectionné`;
      return label;
    },
    labelMonthDropdown: "Choisir le mois",
    labelNext: "Aller au mois suivant",
    labelPrevious: "Aller au mois précédent",
    labelWeekNumber: (weekNumber: number) => `Semaine ${weekNumber}`,
    labelYearDropdown: "Choisir l'année",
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
        label = `Aujourd'hui, ${label}`;
      }
      return label;
    },
    labelNav: "Barre de navigation",
    labelWeekNumberHeader: "Numéro de semaine",
    labelWeekday: (date: Date, options?: DateLibOptions, dateLib?: DateLib) =>
      (dateLib ?? new DateLib(options)).format(date, "cccc"),
  },
};
