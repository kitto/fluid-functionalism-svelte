// Ported from gpbl/react-day-picker packages/react-day-picker/src/useSelection.ts @ v10.0.2 (MIT, see index.ts)
// Svelte: the arguments are getters. All three hooks run, as upstream's do, so switching `mode`
// keeps each mode's own uncontrolled selection.
import type { DateLib } from "./classes/DateLib.js";
import { useMulti } from "./selection/useMulti.svelte.js";
import { useRange } from "./selection/useRange.svelte.js";
import { useSingle } from "./selection/useSingle.svelte.js";
import type { DayPickerProps } from "./types/index.js";
import type { Selection } from "./types/selection.js";

/**
 * Determines the appropriate selection hook to use based on the selection mode
 * and returns the corresponding selection object.
 *
 * @template T - The type of DayPicker props.
 * @param props - The DayPicker props.
 * @param dateLib - The date utility library instance.
 * @returns The selection object for the specified mode, or `undefined` if no
 *   mode is set.
 */
export function useSelection<T extends DayPickerProps>(
  props: () => T,
  dateLib: () => DateLib,
): () => Selection<T> | undefined {
  const single = useSingle<T>(props, dateLib);
  const multi = useMulti<T>(props, dateLib);
  const range = useRange<T>(props, dateLib);

  return () => {
    switch (props().mode) {
      case "single":
        return single;
      case "multiple":
        return multi;
      case "range":
        return range;
      default:
        return undefined;
    }
  };
}
