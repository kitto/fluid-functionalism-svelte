// Ported from gpbl/react-day-picker packages/react-day-picker/src/helpers/getFormatters.ts @ v10.0.2 (MIT, see index.ts)
import * as defaultFormatters from "../formatters/index.js";
import type { DayPickerProps } from "../types/index.js";

/**
 * Merges custom formatters from the props with the default formatters.
 *
 * @param customFormatters The custom formatters provided in the DayPicker
 *   props.
 * @returns The merged formatters object.
 */
export function getFormatters(customFormatters: DayPickerProps["formatters"]) {
  return {
    ...defaultFormatters,
    ...customFormatters,
  };
}
