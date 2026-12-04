// Ported from gpbl/react-day-picker packages/react-day-picker/src/labels/labelMonthDropdown.ts @ v10.0.2 (MIT, see index.ts)
import type { DateLibOptions } from "../classes/DateLib.js";

/**
 * Generates the ARIA label for the months dropdown.
 *
 * @defaultValue `"Choose the Month"`
 * @param options - Optional configuration for the date formatting library.
 * @returns The ARIA label for the months dropdown.
 * @group Labels
 * @see https://daypicker.dev/docs/translation#aria-labels
 */
export function labelMonthDropdown(_options?: DateLibOptions) {
  return "Choose the Month";
}
