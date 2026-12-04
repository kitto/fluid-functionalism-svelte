// Ported from gpbl/react-day-picker packages/react-day-picker/src/helpers/getStyleForModifiers.ts @ v10.0.2 (MIT, see index.ts)
import type {
  CSSProperties,
  Modifiers,
  ModifiersStyles,
  Styles,
} from "../types/index.js";
import { UI } from "../UI.js";

/**
 * Returns the computed style for a day based on its modifiers.
 *
 * This function merges the base styles for the day with any styles associated
 * with active modifiers.
 *
 * @param dayModifiers The modifiers applied to the day.
 * @param styles The base styles for the calendar elements.
 * @param modifiersStyles The styles associated with specific modifiers.
 * @returns The computed style for the day.
 */
export function getStyleForModifiers(
  dayModifiers: Modifiers,
  styles: Partial<Styles> = {},
  modifiersStyles: Partial<ModifiersStyles> = {},
): CSSProperties {
  // Svelte: styles are declaration strings, merged by joining them (the later wins).
  const style: (CSSProperties | undefined)[] = [styles?.[UI.Day]];
  Object.entries(dayModifiers)
    .filter(([, active]) => active === true)
    .forEach(([modifier]) => {
      style.push(modifiersStyles?.[modifier]);
    });
  return style.filter(Boolean).join("; ");
}
