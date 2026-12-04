// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelWeekNumberHeader.ts @ v10.0.2 (MIT, see index.ts)
import type { DateLibOptions } from "../classes/DateLib.js";

/**
 * Generates the ARIA label for the week number header element.
 *
 * @defaultValue `"Week Number"`
 * @param options - Optional configuration for the date formatting library.
 * @returns The ARIA label for the week number header.
 * @group Labels
 * @see https://daypicker.dev/docs/translation#aria-labels
 */
export function labelWeekNumberHeader(_options?: DateLibOptions): string {
  return "Week Number";
}
